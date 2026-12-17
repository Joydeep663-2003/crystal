-- Crystal People (Lite) — Supabase Schema
-- One row per monthly performance review: scores, comment, employee, timestamp.

create extension if not exists "pgcrypto";

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null,
  employee_name text not null,
  department text not null,
  review_month text not null, -- Format: YYYY-MM (e.g. '2026-12')
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  comment text not null,
  reviewer_name text not null default 'Elena Rostova',
  created_at timestamptz not null default now(),
  constraint reviews_employee_month_unique unique (employee_id, review_month)
);

create index if not exists idx_reviews_employee_month
  on public.reviews (employee_id, review_month desc);

create index if not exists idx_reviews_month
  on public.reviews (review_month desc);

-- Prototype RLS: allow read/write via anon key (no auth system required per spec)
alter table public.reviews enable row level security;

drop policy if exists "Allow prototype read access" on public.reviews;
create policy "Allow prototype read access"
  on public.reviews for select
  using (true);

drop policy if exists "Allow prototype insert access" on public.reviews;
create policy "Allow prototype insert access"
  on public.reviews for insert
  with check (true);

drop policy if exists "Allow prototype update access" on public.reviews;
create policy "Allow prototype update access"
  on public.reviews for update
  using (true)
  with check (true);
