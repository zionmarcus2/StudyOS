-- StudyOS — Phase 1 Foundation schema
-- Run this in the Supabase SQL editor (or via the Supabase CLI).
-- Every table is protected by Row-Level Security so a user only ever
-- sees their own rows. The `professors` table is shared reference data.

-- ─────────────────────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";   -- gen_random_uuid()

-- ─────────────────────────────────────────────────────────────
-- profiles — one row per auth user
-- ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  name        text,
  school      text,
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: owner can read"
  on public.profiles for select using (auth.uid() = id);
create policy "profiles: owner can insert"
  on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: owner can update"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create a profile row when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- professors — shared, curated teaching-style profiles (Phase 4 seeds this)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.professors (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  school        text,
  style_profile jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

alter table public.professors enable row level security;

-- Reference data: any authenticated user may read; no client writes.
create policy "professors: authenticated can read"
  on public.professors for select using (auth.role() = 'authenticated');

-- ─────────────────────────────────────────────────────────────
-- courses
-- ─────────────────────────────────────────────────────────────
create table if not exists public.courses (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  code         text,
  color        text,
  drive_url    text,
  professor_id uuid references public.professors(id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.courses enable row level security;

create policy "courses: owner full access"
  on public.courses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists courses_user_idx on public.courses(user_id);

-- ─────────────────────────────────────────────────────────────
-- events — Canvas assignments / calendar items
-- ─────────────────────────────────────────────────────────────
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  course_id   uuid references public.courses(id) on delete cascade,
  uid         text,                          -- iCal UID for idempotent re-import
  summary     text not null,
  description text,
  location    text,
  due_date    timestamptz,
  source      text not null default 'canvas' check (source in ('canvas','manual')),
  created_at  timestamptz not null default now(),
  unique (user_id, uid)
);

alter table public.events enable row level security;

create policy "events: owner full access"
  on public.events for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists events_user_idx on public.events(user_id);
create index if not exists events_course_idx on public.events(course_id);

-- ─────────────────────────────────────────────────────────────
-- notes — per-course free text
-- ─────────────────────────────────────────────────────────────
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  course_id  uuid references public.courses(id) on delete cascade,
  content    text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, course_id)
);

alter table public.notes enable row level security;

create policy "notes: owner full access"
  on public.notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists notes_user_idx on public.notes(user_id);

-- ─────────────────────────────────────────────────────────────
-- tutor_messages — AI tutor chat history
-- ─────────────────────────────────────────────────────────────
create table if not exists public.tutor_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  course_id  uuid references public.courses(id) on delete cascade,
  role       text not null check (role in ('user','assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);

alter table public.tutor_messages enable row level security;

create policy "tutor_messages: owner full access"
  on public.tutor_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists tutor_messages_user_course_idx
  on public.tutor_messages(user_id, course_id, created_at);
