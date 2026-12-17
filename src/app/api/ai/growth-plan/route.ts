import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON } from "@/lib/ai-client";
import { AIGrowthPlanResult, PerformanceReview } from "@/types/review";

interface GrowthPlanRequest {
  employeeName: string;
  roleTitle: string;
  department: string;
  reviews: PerformanceReview[];
}

interface GrowthPlanAIShape {
  summary: string;
  trendLabel: "Rising" | "Steady" | "Needs Attention";
  strengths: string[];
  focusAreas: string[];
  nextMonthActions: string[];
}

function buildFallbackGrowthPlan(req: GrowthPlanRequest): AIGrowthPlanResult {
  const sorted = [...req.reviews].sort((a, b) => a.review_month.localeCompare(b.review_month));
  if (sorted.length === 0) {
    return {
      summary: "No monthly reviews have been recorded yet. Once your manager submits your first check-in, your personalized growth plan will appear here.",
      trendLabel: "Steady",
      strengths: ["Ready for baseline check-in"],
      focusAreas: ["Align on 30-day goals with your manager"],
      nextMonthActions: ["Share your top 2 priorities ahead of your next 1:1"],
      provider: "Local Heuristic Coach (Add GEMINI_API_KEY or GROQ_API_KEY for live LLM)",
      isFallback: true,
    };
  }

  const latest = sorted[sorted.length - 1];
  const first = sorted[0];
  const latestAvg = (latest.output_quality + latest.attendance + latest.teamwork) / 3;
  const firstAvg = (first.output_quality + first.attendance + first.teamwork) / 3;
  const delta = latestAvg - firstAvg;

  const trendLabel: AIGrowthPlanResult["trendLabel"] =
    latestAvg < 3.1 ? "Needs Attention" : delta >= 0.3 ? "Rising" : "Steady";

  const dims = [
    { name: "Output Quality", score: latest.output_quality },
    { name: "Attendance", score: latest.attendance },
    { name: "Teamwork", score: latest.teamwork },
  ].sort((a, b) => b.score - a.score);

  return {
    summary: `Across ${sorted.length} monthly check-ins, your overall score is ${latestAvg.toFixed(1)}/5 (${trendLabel}). Your strongest area is ${dims[0].name} (${dims[0].score}/5), while ${dims[2].name} (${dims[2].score}/5) offers the biggest lever for growth next month.`,
    trendLabel,
    strengths: [
      `${dims[0].name} (${dims[0].score}/5 in ${latest.review_month})`,
      `${dims[1].name} (${dims[1].score}/5 in ${latest.review_month})`,
    ],
    focusAreas: [`Raise ${dims[2].name} from ${dims[2].score}/5 toward ${Math.min(5, dims[2].score + 1)}/5`],
    nextMonthActions: [
      `Review your ${latest.review_month} feedback with your manager and pick 1 concrete habit for ${dims[2].name}.`,
      "Document one measurable win each week before your next monthly check-in.",
    ],
    provider: "Local Heuristic Coach (Add GEMINI_API_KEY or GROQ_API_KEY for live LLM)",
    isFallback: true,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GrowthPlanRequest;
    const sorted = [...(body.reviews ?? [])].sort((a, b) =>
      a.review_month.localeCompare(b.review_month)
    );

    if (sorted.length === 0) {
      return NextResponse.json(buildFallbackGrowthPlan(body));
    }

    const timeline = sorted
      .map(
        (r) =>
          `${r.review_month}: Output Quality=${r.output_quality}/5, Attendance=${r.attendance}/5, Teamwork=${r.teamwork}/5 | Manager feedback: "${r.comment}"`
      )
      .join("\n");

    const systemPrompt = `You are a supportive Career & Performance Coach for employees at Crystal Group.
Synthesize the employee's monthly review timeline into a practical, encouraging growth plan.
Return ONLY valid JSON:
- "summary": 2-3 sentences summarizing their trajectory and key themes
- "trendLabel": exactly one of "Rising", "Steady", or "Needs Attention"
- "strengths": 2 short bullet strings grounded in their scores/comments
- "focusAreas": 1-2 short bullet strings for improvement
- "nextMonthActions": 2-3 concrete, specific actions for next month`;

    const userPrompt = `Employee: ${body.employeeName} — ${body.roleTitle} (${body.department})
Review Timeline (chronological):
${timeline}`;

    const aiResult = await generateStructuredJSON<GrowthPlanAIShape>(systemPrompt, userPrompt);
    if (!aiResult) {
      return NextResponse.json(buildFallbackGrowthPlan(body));
    }

    const result: AIGrowthPlanResult = {
      summary: aiResult.data.summary,
      trendLabel: aiResult.data.trendLabel || "Steady",
      strengths: aiResult.data.strengths ?? [],
      focusAreas: aiResult.data.focusAreas ?? [],
      nextMonthActions: aiResult.data.nextMonthActions ?? [],
      provider: aiResult.provider,
      isFallback: false,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("growth-plan error:", error);
    return NextResponse.json({ error: "Failed to generate growth plan" }, { status: 500 });
  }
}
