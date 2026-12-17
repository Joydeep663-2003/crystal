"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Calendar,
  Loader2,
  MessageSquareText,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AIGrowthPlanResult, PerformanceReview, SessionUser } from "@/types/review";

interface EmployeeDashboardProps {
  user: SessionUser;
  reviews: PerformanceReview[];
}

function DimensionBar({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-bold text-slate-900">{value.toFixed(1)} / 5.0</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function EmployeeDashboard({ user, reviews }: EmployeeDashboardProps) {
  const myReviews = useMemo(() => {
    return reviews
      .filter((r) => r.employee_id === user.id)
      .sort((a, b) => b.review_month.localeCompare(a.review_month));
  }, [reviews, user.id]);

  const [growthPlan, setGrowthPlan] = useState<AIGrowthPlanResult | null>(null);
  const [isLoadingPlan, setIsLoadingPlan] = useState(false);

  const stats = useMemo(() => {
    if (myReviews.length === 0) {
      return { latestAvg: 0, allTimeAvg: 0, avgQ: 0, avgA: 0, avgT: 0 };
    }
    const latest = myReviews[0];
    const latestAvg = (latest.output_quality + latest.attendance + latest.teamwork) / 3;
    const avgQ = myReviews.reduce((s, r) => s + r.output_quality, 0) / myReviews.length;
    const avgA = myReviews.reduce((s, r) => s + r.attendance, 0) / myReviews.length;
    const avgT = myReviews.reduce((s, r) => s + r.teamwork, 0) / myReviews.length;
    const allTimeAvg = (avgQ + avgA + avgT) / 3;
    return { latestAvg, allTimeAvg, avgQ, avgA, avgT };
  }, [myReviews]);

  const fetchGrowthPlan = useCallback(async () => {
    setIsLoadingPlan(true);
    try {
      const res = await fetch("/api/ai/growth-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeName: user.name,
          roleTitle: user.title,
          department: user.department ?? "Team",
          reviews: myReviews,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as AIGrowthPlanResult;
        setGrowthPlan(data);
      }
    } finally {
      setIsLoadingPlan(false);
    }
  }, [myReviews, user.department, user.name, user.title]);

  useEffect(() => {
    fetchGrowthPlan();
  }, [fetchGrowthPlan]);

  const trendBadgeStyle =
    growthPlan?.trendLabel === "Rising"
      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
      : growthPlan?.trendLabel === "Needs Attention"
      ? "bg-amber-500/20 text-amber-200 border-amber-400/30"
      : "bg-indigo-500/20 text-indigo-200 border-indigo-400/30";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Performance Timeline
        </h1>
        <p className="text-sm text-slate-500">
          {user.name} · {user.title} ({user.department})
        </p>
      </div>

      {/* Top Stats + Dimension Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Latest Check-In</p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">
                {stats.latestAvg > 0 ? stats.latestAvg.toFixed(2) : "—"}{" "}
                <span className="text-xs font-normal text-slate-400">/ 5.0</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">All-Time Average</p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">
                {stats.allTimeAvg > 0 ? stats.allTimeAvg.toFixed(2) : "—"}{" "}
                <span className="text-xs font-normal text-slate-400">/ 5.0</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Monthly Reviews</p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">{myReviews.length}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col justify-center space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Average Score by Dimension</h2>
          <DimensionBar label="Output Quality" value={stats.avgQ} />
          <DimensionBar label="Attendance" value={stats.avgA} />
          <DimensionBar label="Teamwork" value={stats.avgT} />
        </div>
      </div>

      {/* AI Personal Growth Coach */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-indigo-200" />
            </div>
            <div>
              <h2 className="text-sm font-bold">AI Personal Growth Coach</h2>
              <p className="text-xs text-slate-300">
                Synthesizes your monthly scores &amp; manager feedback into next-month actions
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {growthPlan && (
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${trendBadgeStyle}`}
              >
                Trajectory: {growthPlan.trendLabel}
              </span>
            )}
            <button
              type="button"
              onClick={fetchGrowthPlan}
              disabled={isLoadingPlan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60"
            >
              {isLoadingPlan && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Refresh
            </button>
          </div>
        </div>

        {isLoadingPlan && !growthPlan ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            Analyzing your performance timeline...
          </div>
        ) : growthPlan ? (
          <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
            <p className="text-sm text-slate-100 leading-relaxed">{growthPlan.summary}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/20 p-3.5">
                <p className="font-semibold text-emerald-200 uppercase tracking-wider text-[11px] mb-1.5">
                  Consistent Strengths
                </p>
                <ul className="list-disc pl-4 space-y-1 text-emerald-100/90">
                  {growthPlan.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/20 p-3.5">
                <p className="font-semibold text-amber-200 uppercase tracking-wider text-[11px] mb-1.5">
                  Focus Areas
                </p>
                <ul className="list-disc pl-4 space-y-1 text-amber-100/90">
                  {growthPlan.focusAreas.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-indigo-500/15 border border-indigo-400/25 p-3.5">
                <p className="font-semibold text-indigo-200 uppercase tracking-wider text-[11px] mb-1.5">
                  Next-Month Actions
                </p>
                <ul className="list-disc pl-4 space-y-1 text-indigo-100/90">
                  {growthPlan.nextMonthActions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">Powered by: {growthPlan.provider}</p>
          </div>
        ) : null}
      </div>

      {/* Chronological Timeline View */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-5 flex items-center gap-2">
          <MessageSquareText className="w-4 h-4 text-indigo-600" />
          Monthly Check-In Timeline
        </h2>

        {myReviews.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            No monthly reviews have been submitted for you yet.
          </p>
        ) : (
          <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {myReviews.map((rev) => {
              const avg = ((rev.output_quality + rev.attendance + rev.teamwork) / 3).toFixed(1);
              const formattedDate = new Date(rev.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <div key={rev.id} className="relative">
                  {/* Timeline Node */}
                  <span className="absolute -left-6 top-1.5 w-4 h-4 rounded-full bg-indigo-600 ring-4 ring-indigo-50" />

                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-lg bg-slate-900 text-white px-2.5 py-1 text-xs font-bold">
                          {rev.review_month}
                        </span>
                        <span className="text-xs text-slate-500">
                          Reviewed by {rev.reviewer_name} · {formattedDate}
                        </span>
                      </div>
                      <span className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-0.5 text-xs font-bold text-indigo-700">
                        Overall {avg} / 5.0
                      </span>
                    </div>

                    {/* 3 Dimension Pills */}
                    <div className="grid grid-cols-3 gap-2.5 mb-3.5">
                      <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
                        <p className="text-[11px] text-slate-500">Output Quality</p>
                        <p className="text-sm font-bold text-slate-900">{rev.output_quality} / 5</p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
                        <p className="text-[11px] text-slate-500">Attendance</p>
                        <p className="text-sm font-bold text-slate-900">{rev.attendance} / 5</p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
                        <p className="text-[11px] text-slate-500">Teamwork</p>
                        <p className="text-sm font-bold text-slate-900">{rev.teamwork} / 5</p>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed bg-white rounded-lg border border-slate-200/80 p-3.5">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
