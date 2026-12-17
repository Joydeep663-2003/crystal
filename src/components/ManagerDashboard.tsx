"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  Loader2,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Wand2,
} from "lucide-react";
import { EMPLOYEES } from "@/lib/employees";
import { seedSupabaseDatabase, StorageStatus, upsertReview } from "@/lib/reviews-service";
import {
  AICoachResult,
  AITeamInsightsResult,
  PerformanceReview,
  SessionUser,
} from "@/types/review";
import { ScoreSelector } from "@/components/ScoreSelector";

interface ManagerDashboardProps {
  user: SessionUser;
  reviews: PerformanceReview[];
  storageStatus: StorageStatus;
  onReviewsUpdated: () => Promise<void>;
}

const AVAILABLE_MONTHS = ["2026-12", "2026-11", "2026-10", "2026-09"];
const DEPARTMENTS = ["All", "Engineering", "Product", "Design", "Operations", "Customer Success"] as const;

export function ManagerDashboard({
  user,
  reviews,
  storageStatus,
  onReviewsUpdated,
}: ManagerDashboardProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>("2026-12");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(EMPLOYEES[8].id); // Start on a pending employee
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "reviewed">("all");

  // Form state
  const [outputQuality, setOutputQuality] = useState<number>(4);
  const [attendance, setAttendance] = useState<number>(4);
  const [teamwork, setTeamwork] = useState<number>(4);
  const [comment, setComment] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // AI Coach state
  const [isCoaching, setIsCoaching] = useState(false);
  const [coachResult, setCoachResult] = useState<AICoachResult | null>(null);

  // AI Team Insights state
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [teamInsights, setTeamInsights] = useState<AITeamInsightsResult | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  const selectedEmployee = useMemo(
    () => EMPLOYEES.find((e) => e.id === selectedEmployeeId) ?? EMPLOYEES[0],
    [selectedEmployeeId]
  );

  const monthReviewsMap = useMemo(() => {
    const map = new Map<string, PerformanceReview>();
    reviews
      .filter((r) => r.review_month === selectedMonth)
      .forEach((r) => map.set(r.employee_id, r));
    return map;
  }, [reviews, selectedMonth]);

  const selectedEmployeeHistory = useMemo(() => {
    return reviews
      .filter((r) => r.employee_id === selectedEmployee.id)
      .sort((a, b) => b.review_month.localeCompare(a.review_month));
  }, [reviews, selectedEmployee.id]);

  // Sync form when switching employee or month
  useEffect(() => {
    const existing = monthReviewsMap.get(selectedEmployee.id);
    if (existing) {
      setOutputQuality(existing.output_quality);
      setAttendance(existing.attendance);
      setTeamwork(existing.teamwork);
      setComment(existing.comment);
    } else {
      setOutputQuality(4);
      setAttendance(4);
      setTeamwork(4);
      setComment("");
    }
    setCoachResult(null);
    setSaveMessage(null);
    setSaveError(null);
  }, [selectedEmployee.id, selectedMonth, monthReviewsMap]);

  // Clear team insights when month changes
  useEffect(() => {
    setTeamInsights(null);
  }, [selectedMonth]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EMPLOYEES.filter((emp) => {
      const isReviewed = monthReviewsMap.has(emp.id);
      if (statusFilter === "pending" && isReviewed) return false;
      if (statusFilter === "reviewed" && !isReviewed) return false;
      if (deptFilter !== "All" && emp.department !== deptFilter) return false;
      if (q && !emp.name.toLowerCase().includes(q) && !emp.role.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, deptFilter, statusFilter, monthReviewsMap]);

  const monthStats = useMemo(() => {
    const list = Array.from(monthReviewsMap.values());
    const reviewedCount = list.length;
    const pendingCount = EMPLOYEES.length - reviewedCount;
    if (reviewedCount === 0) {
      return { reviewedCount, pendingCount, avgOverall: 0 };
    }
    const total = list.reduce(
      (sum, r) => sum + (r.output_quality + r.attendance + r.teamwork) / 3,
      0
    );
    return {
      reviewedCount,
      pendingCount,
      avgOverall: total / reviewedCount,
    };
  }, [monthReviewsMap]);

  async function handleCoachFeedback() {
    setIsCoaching(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/ai/coach-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeName: selectedEmployee.name,
          department: selectedEmployee.department,
          reviewMonth: selectedMonth,
          outputQuality,
          attendance,
          teamwork,
          draftComment: comment,
          recentHistory: selectedEmployeeHistory.filter((r) => r.review_month !== selectedMonth),
        }),
      });
      if (!res.ok) throw new Error("AI coaching request failed");
      const data = (await res.json()) as AICoachResult;
      setCoachResult(data);
    } catch {
      setSaveError("Could not reach AI coach right now. You can still submit your review directly.");
    } finally {
      setIsCoaching(false);
    }
  }

  async function handleSynthesizeTeam() {
    setIsSynthesizing(true);
    try {
      const res = await fetch("/api/ai/team-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: selectedMonth,
          reviews,
          totalEmployees: EMPLOYEES.length,
        }),
      });
      if (!res.ok) throw new Error("Team insights failed");
      const data = (await res.json()) as AITeamInsightsResult;
      setTeamInsights(data);
    } catch {
      setSaveError("Failed to generate team insights.");
    } finally {
      setIsSynthesizing(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) {
      setSaveError("Please add a written comment before submitting the review.");
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      await upsertReview({
        employee_id: selectedEmployee.id,
        employee_name: selectedEmployee.name,
        department: selectedEmployee.department,
        review_month: selectedMonth,
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment: comment.trim(),
        reviewer_name: user.name,
      });
      await onReviewsUpdated();
      setSaveMessage(
        `Saved ${selectedMonth} review for ${selectedEmployee.name}${
          storageStatus.mode === "supabase" ? " to Supabase" : " (Demo Storage)"
        }.`
      );
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save review.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSeedSupabase() {
    setIsSeeding(true);
    setSaveError(null);
    const res = await seedSupabaseDatabase();
    if (res.error) {
      setSaveError(res.error);
    } else {
      await onReviewsUpdated();
      setSaveMessage(`Seeded ${res.insertedCount} sample reviews into Supabase.`);
    }
    setIsSeeding(false);
  }

  const isCurrentlyReviewed = monthReviewsMap.has(selectedEmployee.id);

  return (
    <div className="space-y-6">
      {/* Top Controls & KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manager Check-In Console</h1>
          <p className="text-sm text-slate-500">
            Score your 20-person team monthly across Output Quality, Attendance, and Teamwork
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {storageStatus.mode === "supabase" && reviews.length === 0 && (
            <button
              type="button"
              onClick={handleSeedSupabase}
              disabled={isSeeding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-60"
            >
              {isSeeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              Seed 20-Employee History
            </button>
          )}
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Cycle:
          </label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {AVAILABLE_MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Completed ({selectedMonth})</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {monthStats.reviewedCount}{" "}
              <span className="text-sm font-normal text-slate-400">/ {EMPLOYEES.length}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Pending Check-Ins</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{monthStats.pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Team Average Score</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {monthStats.avgOverall > 0 ? monthStats.avgOverall.toFixed(2) : "—"}{" "}
              <span className="text-sm font-normal text-slate-400">/ 5.0</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* AI Team Pulse Synthesis */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-indigo-200" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-wide">AI Team Pulse · {selectedMonth}</h2>
              <p className="text-xs text-slate-300">
                Synthesizes patterns across all submitted reviews to surface who needs a 1:1
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSynthesizeTeam}
            disabled={isSynthesizing}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60"
          >
            {isSynthesizing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {teamInsights ? "Refresh Team Pulse" : "Generate Team Pulse"}
          </button>
        </div>

        {teamInsights && (
          <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
            <p className="text-sm font-semibold text-indigo-100">{teamInsights.headline}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-1.5">
                <p className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
                  Key Patterns
                </p>
                <ul className="space-y-1 text-slate-300 list-disc pl-4">
                  {teamInsights.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/20 p-3.5 space-y-1.5">
                <p className="font-semibold text-amber-200 uppercase tracking-wider text-[11px]">
                  Needs 1:1 Attention
                </p>
                <ul className="space-y-1 text-amber-100/90 list-disc pl-4">
                  {teamInsights.attentionNeeded.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/20 p-3.5 space-y-1.5">
                <p className="font-semibold text-emerald-200 uppercase tracking-wider text-[11px]">
                  Bright Spots
                </p>
                <ul className="space-y-1 text-emerald-100/90 list-disc pl-4">
                  {teamInsights.brightSpots.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">Powered by: {teamInsights.provider}</p>
          </div>
        )}
      </div>

      {/* Main Split Workspace: Roster (Left) + Review Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 20-Employee Roster */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              Team Roster (20)
            </h2>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              {(["all", "pending", "reviewed"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-2.5 py-1 rounded-md capitalize cursor-pointer transition ${
                    statusFilter === tab
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 mb-3">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredEmployees.map((emp) => {
              const rev = monthReviewsMap.get(emp.id);
              const active = emp.id === selectedEmployee.id;
              const avg = rev
                ? ((rev.output_quality + rev.attendance + rev.teamwork) / 3).toFixed(1)
                : null;

              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => setSelectedEmployeeId(emp.id)}
                  className={`w-full rounded-xl p-3 text-left transition flex items-center justify-between gap-3 cursor-pointer border ${
                    active
                      ? "border-indigo-500 bg-indigo-50/70"
                      : "border-transparent hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full ${emp.avatarColor} text-white flex items-center justify-center text-xs font-bold shrink-0`}
                    >
                      {emp.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{emp.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {emp.department} · {emp.role}
                      </p>
                    </div>
                  </div>
                  {rev ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 shrink-0">
                      {avg}/5
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-700 shrink-0">
                      Pending
                    </span>
                  )}
                </button>
              );
            })}
            {filteredEmployees.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-8">
                No employees match the current filters.
              </p>
            )}
          </div>
        </div>

        {/* Right: Monthly Review Form + AI Feedback Coach */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-full ${selectedEmployee.avatarColor} text-white flex items-center justify-center text-sm font-bold`}
              >
                {selectedEmployee.initials}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selectedEmployee.name}</h2>
                <p className="text-xs text-slate-500">
                  {selectedEmployee.role} · {selectedEmployee.department}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                isCurrentlyReviewed
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              {isCurrentlyReviewed ? `Updating ${selectedMonth} Review` : `New ${selectedMonth} Review`}
            </span>
          </div>

          {/* Mini Recent History Strip */}
          {selectedEmployeeHistory.length > 0 && (
            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Recent Monthly History
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedEmployeeHistory.slice(0, 4).map((hist) => {
                  const avg = (
                    (hist.output_quality + hist.attendance + hist.teamwork) /
                    3
                  ).toFixed(1);
                  return (
                    <div
                      key={hist.id}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-slate-800">{hist.review_month}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="font-semibold text-indigo-600">{avg}/5</span>
                      <span className="text-slate-400 ml-1.5">
                        (Q{hist.output_quality} A{hist.attendance} T{hist.teamwork})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
            <ScoreSelector
              label="Output Quality"
              description="Accuracy, thoroughness, and delivery reliability of monthly work"
              value={outputQuality}
              onChange={setOutputQuality}
            />
            <ScoreSelector
              label="Attendance"
              description="Punctuality, standup presence, and schedule reliability"
              value={attendance}
              onChange={setAttendance}
            />
            <ScoreSelector
              label="Teamwork"
              description="Cross-team collaboration, communication, and unblocking peers"
              value={teamwork}
              onChange={setTeamwork}
            />

            {/* Written Comment + AI Coach */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-sm font-semibold text-slate-900">
                  Written Manager Feedback
                </label>
                <button
                  type="button"
                  onClick={handleCoachFeedback}
                  disabled={isCoaching}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition cursor-pointer disabled:opacity-60"
                >
                  {isCoaching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  Coach &amp; Refine with AI
                </button>
              </div>
              <textarea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write rough notes or full feedback (e.g. 'Shipped checkout refactor fast, missed 2 standups, great mentoring junior devs')..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* AI Coach Suggestion Box */}
            {coachResult && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    AI Feedback Coach · {coachResult.toneLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setComment(coachResult.improvedComment)}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1 text-xs font-semibold text-white transition cursor-pointer"
                  >
                    Apply to Comment
                  </button>
                </div>

                {coachResult.alignmentWarning && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{coachResult.alignmentWarning}</span>
                  </div>
                )}

                <p className="text-sm text-slate-800 bg-white rounded-lg border border-indigo-100 p-3 leading-relaxed">
                  {coachResult.improvedComment}
                </p>

                {coachResult.suggestedGoals.length > 0 && (
                  <div className="text-xs text-slate-700">
                    <p className="font-semibold text-indigo-900 mb-1">
                      Suggested Next-Month Focus:
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {coachResult.suggestedGoals.map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-[11px] text-slate-500">Provider: {coachResult.provider}</p>
              </div>
            )}

            {saveError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {saveError}
              </div>
            )}

            {saveMessage && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {saveMessage}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500">
                Overall:{" "}
                <span className="font-bold text-slate-800">
                  {((outputQuality + attendance + teamwork) / 3).toFixed(2)} / 5.0
                </span>
              </p>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isCurrentlyReviewed ? "Update Monthly Review" : "Submit Monthly Review"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
