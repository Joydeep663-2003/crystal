import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON } from "@/lib/ai-client";
import { AITeamInsightsResult, PerformanceReview } from "@/types/review";

interface TeamInsightsRequest {
  month: string;
  reviews: PerformanceReview[];
  totalEmployees: number;
}

interface TeamInsightsAIShape {
  headline: string;
  bullets: string[];
  attentionNeeded: string[];
  brightSpots: string[];
}

function buildFallbackInsights(req: TeamInsightsRequest): AITeamInsightsResult {
  const monthReviews = req.reviews.filter((r) => r.review_month === req.month);
  if (monthReviews.length === 0) {
    return {
      headline: `No reviews submitted yet for ${req.month}.`,
      bullets: [
        `0 of ${req.totalEmployees} team members have been scored for ${req.month}.`,
        "Start with employees who scored below 3.5 last month to keep 1:1 follow-ups timely.",
      ],
      attentionNeeded: ["Pending monthly check-ins for all 20 team members."],
      brightSpots: ["Historical baseline is ready for month-over-month comparison."],
      provider: "Local Heuristic Insights (Add GEMINI_API_KEY or GROQ_API_KEY for live LLM)",
      isFallback: true,
    };
  }

  const avgQ = monthReviews.reduce((s, r) => s + r.output_quality, 0) / monthReviews.length;
  const avgA = monthReviews.reduce((s, r) => s + r.attendance, 0) / monthReviews.length;
  const avgT = monthReviews.reduce((s, r) => s + r.teamwork, 0) / monthReviews.length;

  const dims = [
    { name: "Output Quality", avg: avgQ },
    { name: "Attendance", avg: avgA },
    { name: "Teamwork", avg: avgT },
  ].sort((a, b) => a.avg - b.avg);

  const lowEmployees = monthReviews
    .filter((r) => (r.output_quality + r.attendance + r.teamwork) / 3 < 3.2)
    .map((r) => `${r.employee_name} (${((r.output_quality + r.attendance + r.teamwork) / 3).toFixed(1)}/5)`);

  const topEmployees = monthReviews
    .filter((r) => (r.output_quality + r.attendance + r.teamwork) / 3 >= 4.4)
    .slice(0, 4)
    .map((r) => `${r.employee_name} (${((r.output_quality + r.attendance + r.teamwork) / 3).toFixed(1)}/5)`);

  return {
    headline: `${monthReviews.length}/${req.totalEmployees} reviews logged for ${req.month} — strongest in ${dims[2].name} (${dims[2].avg.toFixed(1)}/5).`,
    bullets: [
      `Team averages: Output Quality ${avgQ.toFixed(1)}, Attendance ${avgA.toFixed(1)}, Teamwork ${avgT.toFixed(1)}.`,
      `${dims[0].name} is currently the lowest dimension (${dims[0].avg.toFixed(1)}/5) and merits a quick team-level check-in.`,
      `${req.totalEmployees - monthReviews.length} team members still need ${req.month} check-ins completed.`,
    ],
    attentionNeeded:
      lowEmployees.length > 0
        ? lowEmployees
        : ["No reviewed employees are below 3.2/5 this month."],
    brightSpots:
      topEmployees.length > 0
        ? topEmployees
        : ["Consistent 3.5+ performance across reviewed team members."],
    provider: "Local Heuristic Insights (Add GEMINI_API_KEY or GROQ_API_KEY for live LLM)",
    isFallback: true,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as TeamInsightsRequest;
    const monthReviews = (body.reviews ?? []).filter((r) => r.review_month === body.month);

    if (monthReviews.length === 0) {
      return NextResponse.json(buildFallbackInsights(body));
    }

    const digest = monthReviews
      .map(
        (r) =>
          `${r.employee_name} (${r.department}): Q=${r.output_quality}, A=${r.attendance}, T=${r.teamwork} | "${r.comment}"`
      )
      .join("\n");

    const systemPrompt = `You are a People Analytics assistant for Crystal Group (20-person team).
Analyze the monthly performance reviews and return ONLY valid JSON:
- "headline": 1 crisp summary sentence
- "bullets": 3 concise insights (trends across Output Quality, Attendance, Teamwork, or departments)
- "attentionNeeded": 1-3 specific employees or themes needing manager follow-up
- "brightSpots": 1-3 specific employees or teams excelling`;

    const userPrompt = `Month: ${body.month}
Reviewed: ${monthReviews.length} of ${body.totalEmployees} employees
Reviews:
${digest}`;

    const aiResult = await generateStructuredJSON<TeamInsightsAIShape>(systemPrompt, userPrompt);
    if (!aiResult) {
      return NextResponse.json(buildFallbackInsights(body));
    }

    const result: AITeamInsightsResult = {
      headline: aiResult.data.headline,
      bullets: aiResult.data.bullets ?? [],
      attentionNeeded: aiResult.data.attentionNeeded ?? [],
      brightSpots: aiResult.data.brightSpots ?? [],
      provider: aiResult.provider,
      isFallback: false,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("team-insights error:", error);
    return NextResponse.json({ error: "Failed to synthesize team insights" }, { status: 500 });
  }
}
