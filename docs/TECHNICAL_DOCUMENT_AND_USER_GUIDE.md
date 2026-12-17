# Crystal People (Lite) — Technical Documentation & User Guide

**Project:** Crystal Group Hiring Assignment — Monthly Performance Check-In Tool  
**Stack:** Next.js (App Router, React 19, TypeScript), Tailwind CSS, Supabase (PostgreSQL), Google Gemini 2.0 Flash / Groq Llama 3.3 70B  
**Repository:** https://github.com/Joydeep663-2003/crystal

---

## Part 1: One-Page Technical Document

### 1. System Architecture
Crystal People (Lite) is a full-stack Next.js App Router application designed for a 20-person team with two roles (**Manager** and **Employee**):

- **Frontend (`src/components/`):**
  - `LoginScreen.tsx` — Hardcoded role-based login for 1 Manager (`Elena Rostova`) and 20 Employees (`src/lib/employees.ts`) across 5 departments (Engineering, Product, Design, Operations, Customer Success).
  - `ManagerDashboard.tsx` — 20-employee roster with cycle/department/status filters, 1–5 scoring across 3 dimensions, written feedback form, AI Feedback Coach, and AI Team Pulse.
  - `EmployeeDashboard.tsx` — Personal score KPIs, dimension breakdown bars, AI Personal Growth Coach, and chronological monthly check-in timeline.
- **Persistence Layer (`src/lib/supabase.ts`, `src/lib/reviews-service.ts`):**
  - Connects directly to Supabase PostgreSQL via `@supabase/supabase-js`.
  - Uses idempotent `upsert` on `(employee_id, review_month)` so re-scoring a cycle updates the existing row cleanly.
  - Includes a built-in Demo Storage (`localStorage`) fallback when Supabase environment variables are not configured, plus a 1-click **Seed 20-Employee History** button in the Manager Console.
- **Server-Side AI Layer (`src/lib/ai-client.ts`, `src/app/api/ai/*`):**
  - Three dedicated Next.js Route Handlers keep API keys server-side and return structured JSON:
    - `POST /api/ai/coach-feedback` — Score-to-comment alignment check + SBI feedback refinement + 2 next-month goals.
    - `POST /api/ai/team-insights` — Executive synthesis of the 20-person team's monthly cycle.
    - `POST /api/ai/growth-plan` — Personalized trajectory summary, strengths, focus areas, and next-month actions for an employee.
  - Automatically uses `GEMINI_API_KEY` (Gemini 2.0 Flash) or `GROQ_API_KEY` (Llama 3.3 70B), with a deterministic heuristic fallback if no key is configured or rate-limited.

### 2. Database Schema (`supabase/schema.sql`)
One row per monthly performance review in `public.reviews`:

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key (`gen_random_uuid()`) |
| `employee_id` | `text` | Employee identifier (`emp-01` .. `emp-20`) |
| `employee_name` | `text` | Display name |
| `department` | `text` | Engineering, Product, Design, Operations, Customer Success |
| `review_month` | `text` | Cycle key (`YYYY-MM`, e.g. `2026-12`) |
| `output_quality` | `smallint` | `1` to `5` |
| `attendance` | `smallint` | `1` to `5` |
| `teamwork` | `smallint` | `1` to `5` |
| `comment` | `text` | Manager's written review feedback |
| `reviewer_name` | `text` | Defaults to `Elena Rostova` |
| `created_at` | `timestamptz` | Timestamp of submission/update |

- **Unique Constraint:** `(employee_id, review_month)`
- **Indexes:** `(employee_id, review_month desc)` for employee timelines; `(review_month desc)` for manager cycle queries.

---

## Part 2: User Guide

### Logging In
1. Open the app and choose either:
   - **Manager Role:** Click **Elena Rostova (Manager)** on the left panel, or enter `elena@crystalgroup.io`.
   - **Employee Role:** Search or click any of the **20 team members** on the right panel (e.g., `Aarav Mehta`), or enter their `@crystalgroup.io` email.
2. Click **Switch User** in the top-right navbar anytime to test the other role.

### For Managers
1. **Select Review Cycle:** Use the **Cycle** dropdown (`2026-12`, `2026-11`, etc.) to view completion stats (`Completed`, `Pending`, `Team Average`).
2. **Filter Roster:** Filter the 20-person list by `All / Pending / Reviewed`, by department, or by name.
3. **Score & Write Feedback:**
   - Select an employee to see their recent monthly history strip.
   - Rate **Output Quality**, **Attendance**, and **Teamwork** from `1` to `5`.
   - Enter rough notes or full feedback in **Written Manager Feedback**.
4. **Use AI Feedback Coach:** Click **Coach & Refine with AI** to check if your written comment matches your numerical scores, get an SBI-structured rewrite, and click **Apply to Comment** if desired.
5. **Submit:** Click **Submit Monthly Review** (or **Update Monthly Review**) to persist to Supabase.
6. **AI Team Pulse:** Click **Generate Team Pulse** at the top to get a 3-part summary (Key Patterns, Needs 1:1 Attention, Bright Spots) for the active cycle.

### For Employees
1. **Overview & Breakdown:** View your **Latest Check-In** score, **All-Time Average**, **Monthly Reviews** count, and dimension bars for Output Quality, Attendance, and Teamwork.
2. **AI Personal Growth Coach:** Review your automatically generated **Trajectory** (`Rising`, `Steady`, or `Needs Attention`), **Consistent Strengths**, **Focus Areas**, and **Next-Month Actions**.
3. **Check-In Timeline:** Scroll through your chronological monthly cards showing each cycle's date, reviewer, 3 dimension scores, overall score, and manager feedback.

---

## Part 3: Short Note — AI Design & Future Improvements

### Why did we use AI the way we did?
The biggest failure mode in monthly performance check-ins isn't a lack of charts—it's **vague or score-mismatched manager feedback** (e.g., writing `"Good job"` or giving a `2/5` without actionable specifics) and **employees seeing isolated monthly scores without a clear growth path**.

Instead of adding a generic chat widget, we embedded AI at the exact three points where it removes friction and improves review quality:
1. **Manager Feedback Coach (`/api/ai/coach-feedback`):** Detects score-vs-comment mismatches and turns rough manager bullets into constructive Situation-Behavior-Impact (SBI) feedback with concrete next-month goals.
2. **Manager Team Pulse (`/api/ai/team-insights`):** Synthesizes 20 individual reviews into a 30-second executive brief showing who needs a 1:1 follow-up.
3. **Employee Growth Coach (`/api/ai/growth-plan`):** Connects multi-month score trends and manager comments into an actionable personal growth plan.

### What would we improve with more time?
- **Authentication & Strict RLS:** Replace the hardcoded demo login with Supabase Auth (magic links / Google SSO) and row-level security policies restricting employees to their own rows.
- **Persistent Action-Item Tracking:** Save AI-suggested next-month goals to a `goals` table and surface them inside the next month's review form to measure follow-through.
- **Longitudinal Trend Charts & Calibration:** Add multi-month line charts and department-level score distribution checks to spot rater bias.
- **Automated Cycle Reminders:** Scheduled Slack/email nudges for pending end-of-month reviews.
