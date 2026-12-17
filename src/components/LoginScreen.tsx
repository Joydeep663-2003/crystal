"use client";

import React, { useMemo, useState } from "react";
import { Building2, Search, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { EMPLOYEES, MANAGER_USER, employeeToSessionUser } from "@/lib/employees";
import { SessionUser } from "@/types/review";

interface LoginScreenProps {
  onLogin: (user: SessionUser) => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [search, setSearch] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return EMPLOYEES;
    return EMPLOYEES.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q)
    );
  }, [search]);

  function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    const normalized = emailInput.trim().toLowerCase();
    if (!normalized) {
      setLoginError("Enter a team email or use one of the quick-login cards.");
      return;
    }
    if (normalized === MANAGER_USER.email.toLowerCase() || normalized === "manager") {
      setLoginError(null);
      onLogin(MANAGER_USER);
      return;
    }
    const found = EMPLOYEES.find(
      (emp) =>
        emp.email.toLowerCase() === normalized ||
        emp.name.toLowerCase() === normalized
    );
    if (!found) {
      setLoginError("User not found. Try elena@crystalgroup.io or pick any employee below.");
      return;
    }
    setLoginError(null);
    onLogin(employeeToSessionUser(found));
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Brand & Manager Quick Login */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900 text-white p-7 sm:p-8 flex flex-col justify-between shadow-xl">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-medium text-indigo-200 mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Crystal Group · Internal People Tool
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Crystal People <span className="text-indigo-400 font-normal">(Lite)</span>
            </h1>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Monthly performance check-ins for our 20-person team. Score Output Quality,
              Attendance, and Teamwork, get AI-coached feedback, and track growth over time.
            </p>

            {/* Email Sign-In Form */}
            <form onSubmit={handleEmailLogin} className="mt-7 space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Sign in with team email
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="elena@crystalgroup.io or aarav@..."
                  className="flex-1 rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
                >
                  Enter
                </button>
              </div>
              {loginError && <p className="text-xs text-rose-300">{loginError}</p>}
            </form>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Quick Demo · Manager Role
            </p>
            <button
              type="button"
              onClick={() => onLogin(MANAGER_USER)}
              className="w-full rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-4 text-left transition flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-sm">
                  {MANAGER_USER.initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{MANAGER_USER.name}</p>
                  <p className="text-xs text-slate-300">{MANAGER_USER.title}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white">
                <ShieldCheck className="w-3.5 h-3.5" />
                Manager
              </span>
            </button>
          </div>
        </div>

        {/* Right: 20 Employee Quick-Login Directory */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-600" />
                Employee Sign-In (20 Team Members)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any employee to view their personal score history &amp; AI growth plan
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              <Building2 className="w-3.5 h-3.5" />
              No password needed
            </span>
          </div>

          <div className="relative mb-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name, role, or department..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
            {filteredEmployees.map((emp) => (
              <button
                key={emp.id}
                type="button"
                onClick={() => onLogin(employeeToSessionUser(emp))}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 p-3 text-left transition cursor-pointer group"
              >
                <div
                  className={`w-9 h-9 rounded-full ${emp.avatarColor} text-white flex items-center justify-center text-xs font-bold shrink-0`}
                >
                  {emp.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-indigo-700">
                    {emp.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {emp.department} · {emp.role}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
