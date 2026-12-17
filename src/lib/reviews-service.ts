import { generateSeedReviews } from "@/lib/seed-data";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { PerformanceReview, ReviewDraftInput } from "@/types/review";

const LOCAL_STORAGE_KEY = "crystal_people_reviews_v1";

function readLocalReviews(): PerformanceReview[] {
  if (typeof window === "undefined") return generateSeedReviews();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seeded = generateSeedReviews();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as PerformanceReview[];
  } catch {
    return generateSeedReviews();
  }
}

function writeLocalReviews(reviews: PerformanceReview[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

export interface StorageStatus {
  mode: "supabase" | "demo-local";
  error?: string;
}

export async function fetchAllReviews(): Promise<{
  reviews: PerformanceReview[];
  status: StorageStatus;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      reviews: readLocalReviews(),
      status: { mode: "demo-local" },
    };
  }

  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .order("review_month", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return {
      reviews: readLocalReviews(),
      status: { mode: "demo-local", error: error.message },
    };
  }

  return {
    reviews: (data ?? []) as PerformanceReview[],
    status: { mode: "supabase" },
  };
}

export async function upsertReview(input: ReviewDraftInput): Promise<{
  review: PerformanceReview;
  status: StorageStatus;
}> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    const current = readLocalReviews();
    const existingIndex = current.findIndex(
      (r) => r.employee_id === input.employee_id && r.review_month === input.review_month
    );
    const saved: PerformanceReview = {
      id: existingIndex >= 0 ? current[existingIndex].id : `local-${Date.now()}`,
      ...input,
      created_at: new Date().toISOString(),
    };
    const next = [...current];
    if (existingIndex >= 0) {
      next[existingIndex] = saved;
    } else {
      next.unshift(saved);
    }
    writeLocalReviews(next);
    return { review: saved, status: { mode: "demo-local" } };
  }

  const payload = {
    employee_id: input.employee_id,
    employee_name: input.employee_name,
    department: input.department,
    review_month: input.review_month,
    output_quality: input.output_quality,
    attendance: input.attendance,
    teamwork: input.teamwork,
    comment: input.comment.trim(),
    reviewer_name: input.reviewer_name,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("reviews")
    .upsert(payload, { onConflict: "employee_id,review_month" })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to save review to Supabase");
  }

  return {
    review: data as PerformanceReview,
    status: { mode: "supabase" },
  };
}

export async function seedSupabaseDatabase(): Promise<{
  insertedCount: number;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured()) {
    return { insertedCount: 0, error: "Supabase environment variables are not configured." };
  }

  const seeds = generateSeedReviews().map(({ id: _omit, ...rest }) => rest);
  const { data, error } = await supabase
    .from("reviews")
    .upsert(seeds, { onConflict: "employee_id,review_month" })
    .select();

  if (error) {
    return { insertedCount: 0, error: error.message };
  }

  return { insertedCount: data?.length ?? seeds.length };
}
