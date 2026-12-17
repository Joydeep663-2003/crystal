# Crystal People (Lite) — One-Page Technical Document

## 1. Architecture & Tech Stack
- **Frontend & Server Routes:** Next.js (App Router), React 19, TypeScript, Tailwind CSS.
- **Database:** Supabase (PostgreSQL) via `@supabase/supabase-js` with a single normalized `public.reviews` table (`unique (employee_id, review_month)` for idempotent monthly check-in upserts).
- **AI Layer:** Server-side Next.js Route Handlers (`/api/ai/coach-feedback`, `/api/ai/team-insights`, `/api/ai/growth-plan`) calling **Google Gemini 2.0 Flash** (`GEMINI_API_KEY`) or **Groq Llama 3.3 70B** (`GROQ_API_KEY`) with structured JSON output and a deterministic heuristic fallback if no API key is configured.

## 2. Data Model (`supabase/schema.sql`)
Each row in `public.reviews` represents one monthly check-in:
- `id` (uuid, primary key)
- `employee_id`, `employee_name`, `department` (text)
- `review_month` (text, `YYYY-MM`)
- `output_quality`, `attendance`, `teamwork` (smallint, constrained `1..5`)
- `comment` (text), `reviewer_name` (text), `created_at` (timestamptz)

Indexed on `(employee_id, review_month desc)` for fast employee timeline queries and `(review_month desc)` for manager cycle overviews.

## 3. Core Flows
1. **Simple Role Login (`src/components/LoginScreen.tsx`):** Hardcoded 1 Manager (`Elena Rostova`) + 20 Employees across 5 departments. Supports 1-click role switching or email lookup.
2. **Manager Console (`src/components/ManagerDashboard.tsx`):** Filterable 20-person roster showing `Pending` vs `Reviewed` status per month, 1–5 dimension selectors, recent history strip, AI Feedback Coach, and AI Team Pulse.
3. **Employee Timeline (`src/components/EmployeeDashboard.tsx`):** Personal KPI summary, dimension averages, AI Personal Growth Coach, and chronological review timeline.

---

## Short Note: Why We Used AI This Way & What We Would Improve

### Why this AI design?
The biggest failure mode in monthly performance reviews isn't a lack of charts—it's **low-quality, inconsistent feedback** (e.g., managers writing `"Good job"` or giving a `2/5` without actionable specifics) and **employees receiving disconnected monthly scores without a clear path forward**.

Instead of bolting on a generic chatbot, we embedded AI at three high-leverage moments:
1. **Manager Feedback Coach (`/api/ai/coach-feedback`):** Checks alignment between the 1–5 scores and the written draft (flagging contradictions or vague low-score comments), then refines rough bullet notes into constructive Situation-Behavior-Impact (SBI) feedback with two next-month goals.
2. **Manager Team Pulse (`/api/ai/team-insights`):** Synthesizes all 20 reviews for the selected cycle into an executive brief highlighting bright spots and who needs a 1:1 follow-up.
3. **Employee Growth Coach (`/api/ai/growth-plan`):** Translates an employee's multi-month score trajectory and manager comments into a personalized summary, strengths, focus areas, and concrete next-month actions.

### What we would improve with more time
- **Real Auth & Row-Level Security:** Replace the hardcoded demo login with Supabase Auth (magic links / Google SSO) and strict RLS policies so employees can only query their own rows.
- **Persistent AI Insights & Goal Tracking:** Store generated next-month goals in a `goals` table and carry them into the next month's manager review form so follow-through is measured.
- **Calibration & Bias Checks:** Add department-level score distribution checks and longitudinal trend charts (Recharts) for managers.
- **Slack / Email Nudges:** Automated end-of-month reminders for pending check-ins.
