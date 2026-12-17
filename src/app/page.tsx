"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Database, Loader2, LogOut, Sparkles } from "lucide-react";
import { EmployeeDashboard } from "@/components/EmployeeDashboard";
import { LoginScreen } from "@/components/LoginScreen";
import { ManagerDashboard } from "@/components/ManagerDashboard";
import { fetchAllReviews, StorageStatus } from "@/lib/reviews-service";
import { PerformanceReview, SessionUser } from "@/types/review";

export default function HomePage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    mode: "demo-local",
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetchAllReviews();
      setReviews(res.reviews);
      setStorageStatus(res.status);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">Crystal People</span>
                <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 uppercase">
                  {user.role}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Monthly Performance Check-Ins
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              title={
                storageStatus.mode === "supabase"
                  ? "Connected to Supabase PostgreSQL"
                  : "Using browser Demo Storage (add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY in .env.local for Supabase)"
              }
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
                storageStatus.mode === "supabase"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              {storageStatus.mode === "supabase" ? "Supabase Live" : "Demo Storage"}
            </span>

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                {user.initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-slate-900">{user.name}</p>
                <p className="text-[11px] text-slate-500">{user.title}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setUser(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch User
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {isLoading && reviews.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-sm text-slate-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading performance reviews...
          </div>
        ) : user.role === "manager" ? (
          <ManagerDashboard
            user={user}
            reviews={reviews}
            storageStatus={storageStatus}
            onReviewsUpdated={loadReviews}
          />
        ) : (
          <EmployeeDashboard user={user} reviews={reviews} />
        )}
      </main>
    </div>
  );
}
