-- TikTok Moto Awards 2026
-- Run this in Supabase SQL Editor only after creating your own Supabase project.
-- Admin role is assigned manually by the project owner; users cannot promote themselves.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'voter' check (role in ('voter','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.nominations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  nomination_id uuid not null references public.nominations(id) on delete cascade,
  display_name text not null,
  tiktok_handle text,
  tiktok_url text,
  motorcycle_photo_url text,
  description text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  nomination_id uuid not null references public.nominations(id) on delete cascade,
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint one_vote_per_user_per_nomination unique (user_id, nomination_id)
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);


-- Server-side anti-spam: the unique constraint above prevents more than one
-- vote per account per nomination. This trigger additionally rate-limits
-- ordinary voter accounts to one vote every 3 seconds across nominations.
create or replace function public.enforce_vote_rate_limit()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  if not public.is_admin() and exists (
    select 1 from public.votes v
    where v.user_id = new.user_id
      and v.created_at > now() - interval '3 seconds'
  ) then
    raise exception 'Please wait before submitting another vote.';
  end if;
  return new;
end;
$$;

drop trigger if exists votes_rate_limit on public.votes;
create trigger votes_rate_limit
before insert on public.votes
for each row execute procedure public.enforce_vote_rate_limit();

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.nominations enable row level security;
alter table public.candidates enable row level security;
alter table public.votes enable row level security;
alter table public.news enable row level security;

drop policy if exists "Profiles readable by owner or admin" on public.profiles;
create policy "Profiles readable by owner or admin" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "Users update own display name" on public.profiles;
create policy "Users update own display name" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = 'voter');

drop policy if exists "Public read active nominations" on public.nominations;
create policy "Public read active nominations" on public.nominations
for select to anon, authenticated using (is_active = true or public.is_admin());

drop policy if exists "Admins manage nominations" on public.nominations;
create policy "Admins manage nominations" on public.nominations
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read approved candidates" on public.candidates;
create policy "Public read approved candidates" on public.candidates
for select to anon, authenticated using (status = 'approved' or public.is_admin());

drop policy if exists "Admins manage candidates" on public.candidates;
create policy "Admins manage candidates" on public.candidates
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own votes and admins read all" on public.votes;
create policy "Users read own votes and admins read all" on public.votes
for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Authenticated users vote once per nomination" on public.votes;
create policy "Authenticated users vote once per nomination" on public.votes
for insert to authenticated with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.candidates c
    join public.nominations n on n.id = c.nomination_id
    where c.id = candidate_id
      and c.nomination_id = votes.nomination_id
      and c.status = 'approved'
      and n.is_active = true
  )
  and now() < timestamptz '2027-01-01 20:00:00+03'
);

drop policy if exists "Admins read all votes" on public.votes;
create policy "Admins read all votes" on public.votes
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read published news" on public.news;
create policy "Public read published news" on public.news
for select to anon, authenticated using (is_published = true or public.is_admin());

drop policy if exists "Admins manage news" on public.news;
create policy "Admins manage news" on public.news
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Seed the 15 agreed nominations.
insert into public.nominations (title, sort_order) values
('Лучшая Alpha TikTok',1),
('Лучший стантер TikTok',2),
('Лучший эндурист TikTok',3),
('Лучший мотоблогер TikTok',4),
('Лучший обзорщик мотоциклов',5),
('Лучший механик TikTok',6),
('Лучший мотообзор года',7),
('Лучший мототурист TikTok',8),
('Лучший начинающий мотоблогер',9),
('Лучший мотомонтаж TikTok',10),
('Лучший кастом-мотоцикл TikTok',11),
('Лучший юмористический мотоконтент',12),
('Лучший мотоклип TikTok',13),
('Лучшая мотокоманда TikTok',14),
('Лучшая машина',15)
on conflict do nothing;
