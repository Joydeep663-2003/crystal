# Crystal People (Lite)

Internal monthly performance check-in tool for a 20-person team at **Crystal Group**, built with **Next.js (React + TypeScript)**, **Supabase**, and **Free AI APIs** (Google Gemini 2.0 Flash / Groq Llama 3.3 70B).

## Features

- **Simple Role-Based Login:** One-click sign-in as Manager (`Elena Rostova`) or any of the 20 employees across Engineering, Product, Design, Operations, and Customer Success.
- **Manager Dashboard:**
  - Track monthly review completion (`Reviewed` vs `Pending`) across all 20 team members.
  - Score each employee `1–5` across **Output Quality**, **Attendance**, and **Teamwork**, with written feedback.
  - **AI Feedback Coach:** Checks score-to-comment alignment, refines rough notes into constructive SBI feedback, and suggests 2 next-month goals.
  - **AI Team Pulse:** Synthesizes all submitted reviews for a cycle into patterns, bright spots, and 1:1 follow-ups.
- **Employee Dashboard:**
  - Clean chronological timeline of monthly scores and manager feedback.
  - Dimension breakdown bars and **AI Personal Growth Coach** (trajectory, strengths, focus areas, and next-month actions).
- **Supabase Persistence:** One row per monthly review in `public.reviews` (`supabase/schema.sql`), with a built-in one-click sample history seeder and automatic Demo Storage fallback if env vars are not yet configured.

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your keys:
```bash
cp .env.example .env.local
```
- **Supabase:** Create a free project at [supabase.com](https://supabase.com), run `supabase/schema.sql` in the SQL Editor, and copy your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Free AI API (pick one):**
  - `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) (free tier)
  - `GROQ_API_KEY` from [Groq Console](https://console.groq.com/keys) (free tier)

### 3. Run locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). If Supabase is connected with an empty `reviews` table, click **Seed 20-Employee History** in the Manager Console to populate 3+ months of realistic sample reviews.

## Documentation
- [One-Page Technical Document & AI Rationale](docs/TECHNICAL_DOCUMENT.md)
- [Supabase SQL Schema](supabase/schema.sql)
