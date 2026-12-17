import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON } from "@/lib/ai-client";
import { AICoachResult, PerformanceReview } from "@/types/review";

interface CoachRequest {
  employeeName: string;
  department: string;
  reviewMonth: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  draftComment: string;
  recentHistory?: PerformanceReview[];
}

interface CoachAIShape {
  improvedComment: string;
  alignmentWarning: string | null;
  suggestedGoals: string[];
  toneLabel: string;
}

function buildFallbackCoach(req: CoachRequest): AICoachResult {
  const scores = [
    { label: "Output Quality", val: req.outputQuality },
    { label: "Attendance", val: req.attendance },
    { label: "Teamwork", val: req.teamwork },
  ];
  const avg = (req.outputQuality + req.attendance + req.teamwork) / 3;
  const lowest = [...scores].sort((a, b) => a.val - b.val)[0];
  const highest = [...scores].sort((a, b) => b.val - a.val)[0];

  let alignmentWarning: string | null = null;
  if (lowest.val <= 2 && req.draftComment.trim().length < 40) {
    alignmentWarning = `${lowest.label} is scored ${lowest.val}/5, but the comment is brief. Add a concrete example and a recovery step so the employee knows what to change.`;
  } else if (avg >= 4.2 && /late|miss|poor|issue|fail/i.test(req.draftComment)) {
    alignmentWarning = `Scores average ${avg.toFixed(1)}/5, yet the draft highlights issues. Verify whether the scores or the wording should be adjusted for consistency.`;
  } else if (req.draftComment.trim().length < 20) {
    alignmentWarning = "Draft comment is very short. Specific Situation-Behavior-Impact notes make monthly check-ins much more actionable.";
  }

  const baseNote = req.draftComment.trim()
    ? req.draftComment.trim().replace(/\.$/, "")
    : `Solid contributions across ${req.department} this month`;

  const improvedComment = `${baseNote}. Standout strength was ${highest.label} (${highest.val}/5). Going into next month, let's focus on ${lowest.label} (${lowest.val}/5) with clear weekly checkpoints so expectations stay aligned.`;

  return {
    improvedComment,
    alignmentWarning,
    suggestedGoals: [
      `Set one measurable milestone to lift ${lowest.label} from ${lowest.val}/5 next cycle.`,
      `Keep leveraging ${highest.label} (${highest.val}/5) by sharing a quick win or template with the ${req.department} team.`,
    ],
    toneLabel: avg >= 4 ? "Encouraging & Growth-Focused" : "Constructive & Actionable",
    provider: "Local Heuristic Coach (Add GEMINI_API_KEY or GROQ_API_KEY for live LLM)",
    isFallback: true,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CoachRequest;
    if (!body.employeeName) {
      return NextResponse.json({ error: "employeeName is required" }, { status: 400 });
    }

    const historyText = (body.recentHistory ?? [])
      .slice(0, 3)
      .map(
        (r) =>
          `${r.review_month}: Quality ${r.output_quality}/5, Attendance ${r.attendance}/5, Teamwork ${r.teamwork}/5 — "${r.comment}"`
      )
      .join("\n");

    const systemPrompt = `You are an expert People Operations & Engineering Management Coach at Crystal Group.
Your job is to help a manager turn rough performance check-in notes into clear, fair, actionable feedback using the Situation-Behavior-Impact (SBI) framework.
Return ONLY valid JSON with keys:
- "improvedComment": string (2-3 concise sentences, constructive, specific, grounded in the scores and draft notes, never robotic)
- "alignmentWarning": string | null (flag if scores contradict the draft comment, or if a score <= 2 lacks concrete specifics, or if the draft is too vague; null if well-aligned)
- "suggestedGoals": array of exactly 2 short actionable goals for next month
- "toneLabel": short 2-4 word label describing the tone (e.g. "Constructive & Specific")`;

    const userPrompt = `Employee: ${body.employeeName} (${body.department})
Review Month: ${body.reviewMonth}
Scores (1-5): Output Quality=${body.outputQuality}, Attendance=${body.attendance}, Teamwork=${body.teamwork}
Manager Draft Notes: "${body.draftComment || "(empty — manager has not written notes yet)"}"
Recent History:
${historyText || "No prior reviews recorded."}`;

    const aiResult = await generateStructuredJSON<CoachAIShape>(systemPrompt, userPrompt);
    if (!aiResult) {
      return NextResponse.json(buildFallbackCoach(body));
    }

    const result: AICoachResult = {
      improvedComment: aiResult.data.improvedComment,
      alignmentWarning: aiResult.data.alignmentWarning ?? null,
      suggestedGoals: Array.isArray(aiResult.data.suggestedGoals)
        ? aiResult.data.suggestedGoals.slice(0, 2)
        : [],
      toneLabel: aiResult.data.toneLabel || "Constructive & Specific",
      provider: aiResult.provider,
      isFallback: false,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("coach-feedback error:", error);
    return NextResponse.json({ error: "Failed to generate feedback coaching" }, { status: 500 });
  }
}
