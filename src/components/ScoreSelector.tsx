"use client";

import React from "react";

interface ScoreSelectorProps {
  label: string;
  description: string;
  value: number;
  onChange: (val: number) => void;
}

const SCORE_LABELS: Record<number, string> = {
  1: "Needs Urgent Focus",
  2: "Below Expectations",
  3: "Meets Expectations",
  4: "Exceeds Expectations",
  5: "Exceptional",
};

export function ScoreSelector({
  label,
  description,
  value,
  onChange,
}: ScoreSelectorProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div>
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
          {value}/5 · {SCORE_LABELS[value]}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((score) => {
          const active = value === score;
          return (
            <button
              key={score}
              type="button"
              onClick={() => onChange(score)}
              className={`h-10 rounded-lg text-sm font-semibold transition-all cursor-pointer border ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                  : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50"
              }`}
            >
              {score}
            </button>
          );
        })}
      </div>
    </div>
  );
}
