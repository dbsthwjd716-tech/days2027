-- ============================================================
--  나의 성장 다이어리 2027 · Supabase 스키마
--  모든 테이블은 user_id = auth.uid() 인 행만 읽고 쓸 수 있습니다 (RLS).
-- ============================================================

begin;
create extension if not exists pgcrypto;

-- 관리자(SQL Editor)만 허용 계정을 등록합니다. 기본값은 접근 차단입니다.
create table if not exists public.days27_allowed_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.days27_allowed_users enable row level security;
revoke all on public.days27_allowed_users from public, anon, authenticated;
create or replace function public.days27_is_allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.days27_allowed_users where user_id = (select auth.uid()));
$$;
revoke all on function public.days27_is_allowed() from public, anon, authenticated;
grant execute on function public.days27_is_allowed() to authenticated;


-- ---------- 공통: 테이블 생성 + RLS 정책 헬퍼 ----------
create or replace function public.days27_enable_rls(t text) returns void
language plpgsql as $$
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('drop policy if exists "days27 own rows" on public.%I', t);
  execute format(
    'create policy "days27 own rows" on public.%I for all to authenticated
       using (user_id = (select auth.uid()) and (select public.days27_is_allowed()))
       with check (user_id = (select auth.uid()) and (select public.days27_is_allowed()))', t);
  execute format('revoke all on public.%I from public, anon', t);
  execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
end $$;

-- ---------- 프로필 / 설정 ----------
create table if not exists public.days27_profile (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade unique,
  name text, name_en text, email text, phone text, birth date, address text,
  headline text, summary text, links text, photo_path text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- 다이어리 ----------
create table if not exists public.days27_diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  mood text, stickers jsonb not null default '[]'::jsonb,
  weather text, title text, content text,
  gratitude jsonb not null default '[]'::jsonb,
  schedule jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.days27_month_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ym text not null, goals text, review text,
  created_at timestamptz not null default now(),
  unique (user_id, ym)
);

create table if not exists public.days27_year_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  year int not null, word text, goals text, review text,
  created_at timestamptz not null default now(),
  unique (user_id, year)
);

-- ---------- 플랜 ----------
create table if not exists public.days27_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, area text, description text,
  start_date date, end_date date, sticker text, status text default 'active',
  career_added boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  plan_id uuid not null references public.days27_plans on delete cascade,
  title text not null, due date, done boolean not null default false,
  weight int not null default 1, rank int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists days27_milestones_plan_idx on public.days27_milestones (plan_id);

-- ---------- 투두 / D-Day ----------
create table if not exists public.days27_todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, priority text not null default 'B', rank int not null default 1,
  status text not null default 'todo', due date, category text, memo text,
  plan_id uuid references public.days27_plans on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_ddays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, date date not null, category text, sticker text,
  repeat_yearly boolean not null default false, memo text,
  created_at timestamptz not null default now()
);

-- ---------- 여행 ----------
create table if not exists public.days27_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, destination text, start_date date, end_date date,
  budget numeric not null default 0, memo text, sticker text,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_trip_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null references public.days27_trips on delete cascade,
  day date, time text, title text not null, place text, memo text,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_trip_checklist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null references public.days27_trips on delete cascade,
  title text not null, done boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- 가계부 ----------
create table if not exists public.days27_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null, type text not null check (type in ('income','expense')),
  amount numeric not null default 0, category text, memo text, method text,
  trip_id uuid references public.days27_trips on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ym text not null, category text not null, amount numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, ym, category)
);

-- ---------- 갤러리 ----------
create table if not exists public.days27_albums (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, description text, date date, sticker text,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  album_id uuid references public.days27_albums on delete set null,
  path text not null, caption text, date date, favorite boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- 커리어 ----------
create table if not exists public.days27_career_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type text not null, title text not null, org text,
  start_date date, end_date date, score text, description text,
  rank int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, company text, position text, status text default 'draft',
  created_at timestamptz not null default now()
);

create table if not exists public.days27_cover_letter_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  letter_id uuid not null references public.days27_cover_letters on delete cascade,
  question text not null, answer text, char_limit int, rank int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- 나만의 게시판 ----------
create table if not exists public.days27_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, layout text not null default 'list', sticker text,
  fields jsonb not null default '[]'::jsonb, rank int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.days27_board_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  board_id uuid not null references public.days27_boards on delete cascade,
  title text not null, content text, data jsonb not null default '{}'::jsonb,
  image_path text,
  created_at timestamptz not null default now()
);

-- ---------- RLS 일괄 적용 ----------
select public.days27_enable_rls(t) from unnest(array[
  'days27_profile','days27_diary_entries','days27_month_notes','days27_year_notes','days27_plans','days27_milestones',
  'days27_todos','days27_ddays','days27_trips','days27_trip_items','days27_trip_checklist','days27_transactions','days27_budgets',
  'days27_albums','days27_photos','days27_career_items','days27_cover_letters','days27_cover_letter_answers',
  'days27_boards','days27_board_posts'
]) as t;
drop function public.days27_enable_rls(text);

-- ---------- 사진 저장소 (비공개 버킷, 본인 폴더만) ----------
insert into storage.buckets (id, name, public)
values ('days27_photos', 'days27_photos', false)
on conflict (id) do update set public = false;

drop policy if exists "days27_photos own folder" on storage.objects;
create policy "days27_photos own folder" on storage.objects for all to authenticated
  using (bucket_id = 'days27_photos' and (select public.days27_is_allowed()) and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'days27_photos' and (select public.days27_is_allowed()) and (storage.foldername(name))[1] = (select auth.uid())::text);


commit;

-- Google 로그인으로 auth.users에 계정이 생성된 후 SQL Editor에서 실행:
-- insert into public.days27_allowed_users (user_id)
-- select id from auth.users where email = 'YOUR_GOOGLE_EMAIL'
-- on conflict do nothing;
-- 기존 md_single_user_guard가 설치된 경우 별도로 검토 후 제거해야 합니다.

begin;
create table if not exists public.days27_planner_records (id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade, kind text not null, payload jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
create index if not exists days27_planner_records_user_idx on public.days27_planner_records(user_id);
alter table public.days27_planner_records enable row level security;
revoke all on public.days27_planner_records from public, anon, authenticated;
grant select,insert,update,delete on public.days27_planner_records to authenticated;
drop policy if exists "days27 planner own rows" on public.days27_planner_records;
create policy "days27 planner own rows" on public.days27_planner_records for all to authenticated using (user_id=(select auth.uid()) and (select public.days27_is_allowed())) with check (user_id=(select auth.uid()) and (select public.days27_is_allowed()));
commit;
