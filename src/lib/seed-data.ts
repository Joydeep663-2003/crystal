import { EMPLOYEES } from "@/lib/employees";
import { PerformanceReview } from "@/types/review";

const COMMENT_TEMPLATES: Record<string, { high: string; mid: string; low: string }> = {
  Engineering: {
    high: "Consistently shipped clean, well-tested PRs ahead of sprint deadlines and unblocked teammates during code reviews.",
    mid: "Delivered core sprint tickets reliably; opportunity to document architecture decisions earlier and tighten PR turnaround.",
    low: "Missed two sprint handoffs and had recurring regressions in staging; let's pair on test coverage and daily standup check-ins.",
  },
  Product: {
    high: "Drove crystal-clear PRDs and aligned engineering and design early, reducing scope churn across the release.",
    mid: "Kept roadmap milestones on track; stakeholder updates could be more proactive when priorities shift mid-sprint.",
    low: "Requirements were finalized late in the cycle, causing rework; needs tighter discovery cadence before sprint planning.",
  },
  Design: {
    high: "Delivered thoughtful user flows and high-craft Figma specs, incorporating usability feedback within 24 hours.",
    mid: "Solid visual execution on core screens; aim to share early wireframes sooner for engineering feasibility checks.",
    low: "Design handoffs lacked edge-case states, slowing frontend build; let's use the pre-handoff checklist consistently.",
  },
  Operations: {
    high: "Streamlined vendor onboarding and kept SLA turnaround under 4 hours with zero compliance gaps.",
    mid: "Handled day-to-day operational queues steadily; documenting runbooks for recurring requests will help team coverage.",
    low: "Several cross-team requests stalled without status updates; needs clearer ownership tracking in the ops queue.",
  },
  "Customer Success": {
    high: "Maintained 98% CSAT across enterprise accounts and turned two at-risk renewals into multi-year expansions.",
    mid: "Responsive to client tickets and onboarding calls; deeper root-cause notes in CRM will help product triage.",
    low: "Follow-up cadence slipped on three onboarding accounts, impacting time-to-value; let's review weekly account health.",
  },
};

function clampScore(n: number): number {
  return Math.max(1, Math.min(5, Math.round(n)));
}

function pickComment(department: string, avg: number): string {
  const templates = COMMENT_TEMPLATES[department] ?? COMMENT_TEMPLATES.Engineering;
  if (avg >= 4.2) return templates.high;
  if (avg >= 3.2) return templates.mid;
  return templates.low;
}

export function generateSeedReviews(): PerformanceReview[] {
  const months = ["2026-09", "2026-10", "2026-11", "2026-12"];
  const reviews: PerformanceReview[] = [];

  EMPLOYEES.forEach((emp, idx) => {
    // 2026-09, 2026-10, 2026-11 for all 20 employees; 2026-12 for first 8 employees
    const empMonths = idx < 8 ? months : months.slice(0, 3);

    empMonths.forEach((month, mIdx) => {
      // Deterministic varied patterns: some rising, some steady, a few needing attention
      const base = idx % 5 === 0 ? 4.4 : idx % 4 === 3 ? 2.9 : 3.7;
      const trend = idx % 3 === 0 ? mIdx * 0.3 : idx % 7 === 0 ? -mIdx * 0.25 : 0.1 * ((mIdx + idx) % 2);

      const output_quality = clampScore(base + trend + ((idx + mIdx) % 3 === 0 ? 0.4 : -0.1));
      const attendance = clampScore(base + (idx % 6 === 2 ? -0.8 : 0.4) + (mIdx === 2 && idx % 5 === 3 ? -1 : 0));
      const teamwork = clampScore(base + trend + (idx % 4 === 1 ? 0.3 : 0));
      const avg = (output_quality + attendance + teamwork) / 3;

      const day = String(24 + (idx % 4)).padStart(2, "0");
      reviews.push({
        id: `seed-${emp.id}-${month}`,
        employee_id: emp.id,
        employee_name: emp.name,
        department: emp.department,
        review_month: month,
        output_quality,
        attendance,
        teamwork,
        comment: pickComment(emp.department, avg),
        reviewer_name: "Elena Rostova",
        created_at: `${month}-${day}T16:30:00.000Z`,
      });
    });
  });

  return reviews;
}
