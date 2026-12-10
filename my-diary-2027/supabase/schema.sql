-- ============================================================
--  나의 성장 다이어리 2027 · Supabase 스키마
--  모든 테이블은 user_id = auth.uid() 인 행만 읽고 쓸 수 있습니다 (RLS).
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- 공통: 테이블 생성 + RLS 정책 헬퍼 ----------
create or replace function public._md_enable_rls(t text) returns void
language plpgsql as $$
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('drop policy if exists "own rows" on public.%I', t);
  execute format(
    'create policy "own rows" on public.%I for all to authenticated
       using (user_id = (select auth.uid()))
       with check (user_id = (select auth.uid()))', t);
  execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
end $$;

-- ---------- 프로필 / 설정 ----------
create table if not exists public.profile (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade unique,
  name text, name_en text, email text, phone text, birth date, address text,
  headline text, summary text, links text, photo_path text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- 다이어리 ----------
create table if not exists public.diary_entries (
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

create table if not exists public.month_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ym text not null, goals text, review text,
  created_at timestamptz not null default now(),
  unique (user_id, ym)
);

create table if not exists public.year_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  year int not null, word text, goals text, review text,
  created_at timestamptz not null default now(),
  unique (user_id, year)
);

-- ---------- 플랜 ----------
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, area text, description text,
  start_date date, end_date date, sticker text, status text default 'active',
  career_added boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  plan_id uuid not null references public.plans on delete cascade,
  title text not null, due date, done boolean not null default false,
  weight int not null default 1, rank int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists milestones_plan_idx on public.milestones (plan_id);

-- ---------- 투두 / D-Day ----------
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, priority text not null default 'B', rank int not null default 1,
  status text not null default 'todo', due date, category text, memo text,
  plan_id uuid references public.plans on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.ddays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, date date not null, category text, sticker text,
  repeat_yearly boolean not null default false, memo text,
  created_at timestamptz not null default now()
);

-- ---------- 여행 ----------
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, destination text, start_date date, end_date date,
  budget numeric not null default 0, memo text, sticker text,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null references public.trips on delete cascade,
  day date, time text, title text not null, place text, memo text,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_checklist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null references public.trips on delete cascade,
  title text not null, done boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- 가계부 ----------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null, type text not null check (type in ('income','expense')),
  amount numeric not null default 0, category text, memo text, method text,
  trip_id uuid references public.trips on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ym text not null, category text not null, amount numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, ym, category)
);

-- ---------- 갤러리 ----------
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, description text, date date, sticker text,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  album_id uuid references public.albums on delete set null,
  path text not null, caption text, date date, favorite boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- 커리어 ----------
create table if not exists public.career_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type text not null, title text not null, org text,
  start_date date, end_date date, score text, description text,
  rank int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, company text, position text, status text default 'draft',
  created_at timestamptz not null default now()
);

create table if not exists public.cover_letter_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  letter_id uuid not null references public.cover_letters on delete cascade,
  question text not null, answer text, char_limit int, rank int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- 나만의 게시판 ----------
create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, layout text not null default 'list', sticker text,
  fields jsonb not null default '[]'::jsonb, rank int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.board_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  board_id uuid not null references public.boards on delete cascade,
  title text not null, content text, data jsonb not null default '{}'::jsonb,
  image_path text,
  created_at timestamptz not null default now()
);

-- ---------- RLS 일괄 적용 ----------
select public._md_enable_rls(t) from unnest(array[
  'profile','diary_entries','month_notes','year_notes','plans','milestones',
  'todos','ddays','trips','trip_items','trip_checklist','transactions','budgets',
  'albums','photos','career_items','cover_letters','cover_letter_answers',
  'boards','board_posts'
]) as t;
drop function public._md_enable_rls(text);

-- ---------- 사진 저장소 (비공개 버킷, 본인 폴더만) ----------
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "photos own folder" on storage.objects;
create policy "photos own folder" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- 나만 쓰는 앱: 계정은 1개까지만 ----------
create or replace function public.md_single_user_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from auth.users) >= 1 then
    raise exception '이 다이어리는 계정 1개만 사용할 수 있습니다.';
  end if;
  return new;
end $$;
revoke execute on function public.md_single_user_guard() from public, anon, authenticated;

drop trigger if exists md_single_user_guard on auth.users;
create trigger md_single_user_guard before insert on auth.users
  for each row execute function public.md_single_user_guard();
