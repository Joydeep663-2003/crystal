export type UserRole = "manager" | "employee";

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: "Engineering" | "Product" | "Design" | "Operations" | "Customer Success";
  email: string;
  initials: string;
  avatarColor: string;
}

export interface SessionUser {
  id: string;
  name: string;
  role: UserRole;
  title: string;
  email: string;
  initials: string;
  department?: Employee["department"];
}

export interface PerformanceReview {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  review_month: string; // YYYY-MM
  output_quality: number; // 1-5
  attendance: number; // 1-5
  teamwork: number; // 1-5
  comment: string;
  reviewer_name: string;
  created_at: string;
}

export interface ReviewDraftInput {
  employee_id: string;
  employee_name: string;
  department: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  reviewer_name: string;
}

export interface AICoachResult {
  improvedComment: string;
  alignmentWarning: string | null;
  suggestedGoals: string[];
  toneLabel: string;
  provider: string;
  isFallback: boolean;
}

export interface AITeamInsightsResult {
  headline: string;
  bullets: string[];
  attentionNeeded: string[];
  brightSpots: string[];
  provider: string;
  isFallback: boolean;
}

export interface AIGrowthPlanResult {
  summary: string;
  trendLabel: "Rising" | "Steady" | "Needs Attention";
  strengths: string[];
  focusAreas: string[];
  nextMonthActions: string[];
  provider: string;
  isFallback: boolean;
}
