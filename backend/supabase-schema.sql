-- TikTok Moto Awards 2026 — Supabase cloud schema + initial content
-- Run once in Supabase SQL Editor. Do not expose a service_role key in the website.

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
  tiktok_handle text not null,
  tiktok_url text,
  motorcycle_photo_url text,
  avatar_url text,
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
  is_manual boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null
);
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- Keep one normal vote per user/category, while allowing multiple audited admin corrections.
alter table public.votes add column if not exists is_manual boolean not null default false;
alter table public.votes add column if not exists created_by uuid references public.profiles(id) on delete set null;
alter table public.votes drop constraint if exists one_vote_per_user_per_nomination;
create unique index if not exists votes_one_normal_vote_per_user_nomination
  on public.votes(user_id, nomination_id) where is_manual = false;
create index if not exists votes_created_at_idx on public.votes(created_at desc);

-- Idempotency for repeatable seed execution.
create unique index if not exists nominations_title_uidx on public.nominations(title);
create unique index if not exists candidates_nomination_handle_uidx on public.candidates(nomination_id, tiktok_handle);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.enforce_vote_rate_limit()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() and exists (
    select 1 from public.votes v
    where v.user_id = new.user_id and v.created_at > now() - interval '3 seconds'
  ) then
    raise exception 'Please wait before submitting another vote.';
  end if;
  return new;
end;
$$;
drop trigger if exists votes_rate_limit on public.votes;
create trigger votes_rate_limit before insert on public.votes
for each row execute procedure public.enforce_vote_rate_limit();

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
for update to authenticated using (id = auth.uid())
with check (id = auth.uid() and role = 'voter');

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
  and is_manual = false
  and created_by is null
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.approval_status = 'approved'
  )
  and exists (
    select 1 from public.candidates c
    join public.nominations n on n.id = c.nomination_id
    where c.id = candidate_id and c.nomination_id = votes.nomination_id
      and c.status = 'approved' and n.is_active = true
  )
  and now() < timestamptz '2027-01-01 20:00:00+03'
);
drop policy if exists "Admins manage votes" on public.votes;
create policy "Admins manage votes" on public.votes
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read published news" on public.news;
create policy "Public read published news" on public.news
for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admins manage news" on public.news;
create policy "Admins manage news" on public.news
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public visitors receive aggregate counts only, never voter identities.
create or replace function public.public_vote_tallies()
returns table (
  nomination_id uuid,
  nomination_title text,
  candidate_id uuid,
  display_name text,
  tiktok_handle text,
  vote_count bigint
)
language sql stable security definer set search_path = public
as $$
  select n.id, n.title, c.id, c.display_name, c.tiktok_handle, count(v.id)::bigint
  from public.nominations n
  join public.candidates c on c.nomination_id = n.id
  left join public.votes v on v.candidate_id = c.id and v.nomination_id = n.id
  where n.is_active = true and c.status = 'approved'
  group by n.id, n.title, c.id, c.display_name, c.tiktok_handle;
$$;
grant execute on function public.public_vote_tallies() to anon, authenticated;

-- Server-only Edge Function permissions. Never expose the service_role key in the browser.
grant select, update on table public.profiles to service_role;
grant select on table public.nominations, public.candidates, public.votes to service_role;
grant insert, delete on table public.votes to service_role;

-- Seed the 15 nomination categories.
insert into public.nominations (title, sort_order) values
('Лучшая Alpha TikTok', 1),
('Лучший стантер TikTok', 2),
('Лучший эндурист TikTok', 3),
('Лучший мотоблогер TikTok', 4),
('Лучший обзорщик мотоциклов', 5),
('Лучший механик TikTok', 6),
('Лучший мотообзор года', 7),
('Лучший мототурист TikTok', 8),
('Лучший начинающий мотоблогер', 9),
('Лучший мотомонтаж TikTok', 10),
('Лучший кастом-мотоцикл TikTok', 11),
('Лучший юмористический мотоконтент', 12),
('Лучший мотоклип TikTok', 13),
('Лучшая мотокоманда TikTok', 14),
('Лучшая машина', 15)
on conflict (title) do update set sort_order = excluded.sort_order, is_active = true;

-- The current app.js contains 15 built-in participant cards. This seeds those
-- same 15 people into each of the 15 categories, matching the current UI.
insert into public.candidates
  (nomination_id, display_name, tiktok_handle, tiktok_url, motorcycle_photo_url, description, status)
values
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая Alpha TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший стантер TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший эндурист TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоблогер TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший обзорщик мотоциклов'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший механик TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотообзор года'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мототурист TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший начинающий мотоблогер'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотомонтаж TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший кастом-мотоцикл TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший юмористический мотоконтент'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучший мотоклип TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая мотокоманда TikTok'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@jopjop790', 'jopjop790', 'https://www.tiktok.com/@jopjop790', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-01.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@balenciaga_fyp', 'balenciaga_fyp', 'https://www.tiktok.com/@balenciaga_fyp', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-02.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@swaaag267', 'swaaag267', 'https://www.tiktok.com/@swaaag267', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-03.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@shrmxvod', 'shrmxvod', 'https://www.tiktok.com/@shrmxvod', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-04.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@killedmmz', 'killedmmz', 'https://www.tiktok.com/@killedmmz', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-05.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@qeater3', 'qeater3', 'https://www.tiktok.com/@qeater3', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-06.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@baton_844', 'baton_844', 'https://www.tiktok.com/@baton_844', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-07.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@artim515', 'artim515', 'https://www.tiktok.com/@artim515', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-08.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@kkkkak093', 'kkkkak093', 'https://www.tiktok.com/@kkkkak093', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-09.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@motyy_vn', 'motyy_vn', 'https://www.tiktok.com/@motyy_vn', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-10.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@ikk.ikk930', 'ikk.ikk930', 'https://www.tiktok.com/@ikk.ikk930', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-11.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@chiribasik164', 'chiribasik164', 'https://www.tiktok.com/@chiribasik164', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-12.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@toxa329', 'toxa329', 'https://www.tiktok.com/@toxa329', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-13.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), '@mega_gom5', 'mega_gom5', 'https://www.tiktok.com/@mega_gom5', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/avatar-14.webp', 'УЧАСТНИК ПРЕМИИ', 'approved'),
((select id from public.nominations where title = 'Лучшая машина'), 'Артём Филимонов', '_.artemcik._', 'https://www.tiktok.com/@_.artemcik._', 'https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/assets/artem-alpha.webp', 'СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ', 'approved')
on conflict (nomination_id, tiktok_handle) do update
set display_name = excluded.display_name,
    tiktok_url = excluded.tiktok_url,
    motorcycle_photo_url = excluded.motorcycle_photo_url,
    status = 'approved';

-- After registering your own account, replace the UUID below with its auth.users id:
-- update public.profiles set role = 'admin' where id = 'YOUR-AUTH-USER-UUID';


-- Username-only login for TikTok Moto Awards.
alter table public.profiles
  add column if not exists login_key text,
  add column if not exists login_failed_attempts integer not null default 0,
  add column if not exists login_locked_until timestamptz;
create unique index if not exists profiles_login_key_uidx
  on public.profiles (login_key) where login_key is not null;
create table if not exists public.auth_rate_limits (
  bucket_hash text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0
);
alter table public.auth_rate_limits enable row level security;
revoke all on public.auth_rate_limits from anon, authenticated;
grant all on public.auth_rate_limits to service_role;
create or replace function public.tma_rate_limit(
  p_bucket_hash text, p_max_attempts integer, p_window_seconds integer
) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_attempts integer;
begin
  insert into public.auth_rate_limits (bucket_hash, window_started_at, attempts)
  values (p_bucket_hash, now(), 1)
  on conflict (bucket_hash) do update
    set attempts = case when public.auth_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then 1 else public.auth_rate_limits.attempts + 1 end,
        window_started_at = case when public.auth_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then now() else public.auth_rate_limits.window_started_at end
  returning attempts into v_attempts;
  return v_attempts <= p_max_attempts;
end;
$$;
revoke all on function public.tma_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.tma_rate_limit(text, integer, integer) to service_role;

create or replace function private.handle_new_tma_user()
returns trigger language plpgsql security definer set search_path = '' as $function$
begin
  insert into public.profiles
    (id, display_name, role, email, contact_method, contact_value, approval_status)
  values (
    new.id,
    nullif(new.raw_user_meta_data->>'name',''),
    'voter',
    case when new.email like '%@auth.tiktok-moto-awards.invalid' then null else new.email end,
    case when new.raw_user_meta_data->>'contact_method' in ('tiktok','telegram')
      then new.raw_user_meta_data->>'contact_method' else null end,
    nullif(new.raw_user_meta_data->>'contact_value',''),
    'pending'
  )
  on conflict (id) do update set
    display_name = coalesce(excluded.display_name, public.profiles.display_name),
    email = coalesce(excluded.email, public.profiles.email),
    contact_method = coalesce(excluded.contact_method, public.profiles.contact_method),
    contact_value = coalesce(excluded.contact_value, public.profiles.contact_value);
  return new;
end;
$function$;


-- Final hardening for username-only login: rate-limit buckets stay in private schema.
create schema if not exists private;
create table if not exists private.auth_rate_limits (
  bucket_hash text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0
);
alter table private.auth_rate_limits enable row level security;
revoke all on private.auth_rate_limits from public, anon, authenticated;
grant all on private.auth_rate_limits to service_role;
drop table if exists public.auth_rate_limits;
alter table public.profiles
  drop column if exists login_failed_attempts,
  drop column if exists login_locked_until;
create or replace function public.tma_rate_limit(
  p_bucket_hash text, p_max_attempts integer, p_window_seconds integer
) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_attempts integer;
begin
  insert into private.auth_rate_limits (bucket_hash, window_started_at, attempts)
  values (p_bucket_hash, now(), 1)
  on conflict (bucket_hash) do update
    set attempts = case when private.auth_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then 1 else private.auth_rate_limits.attempts + 1 end,
        window_started_at = case when private.auth_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then now() else private.auth_rate_limits.window_started_at end
  returning attempts into v_attempts;
  return v_attempts <= p_max_attempts;
end;
$$;
revoke all on function public.tma_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.tma_rate_limit(text, integer, integer) to service_role;

-- Assign the pre-existing owner account its platform-qualified username without changing its UUID.
update public.profiles
set login_key = 'tiktok:_.artemcik._',
    contact_method = 'tiktok',
    contact_value = '_.artemcik._'
where role = 'admin' and display_name = '_.artemcik._';


-- Shared participant directory and public avatar storage.
alter table public.candidates add column if not exists avatar_url text;
create unique index if not exists candidates_nomination_handle_unique
  on public.candidates (nomination_id, lower(tiktok_handle));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('candidate-avatars', 'candidate-avatars', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Candidate avatars public read" on storage.objects;
create policy "Candidate avatars public read" on storage.objects
for select to anon, authenticated using (bucket_id = 'candidate-avatars');
drop policy if exists "Candidate avatars admin upload" on storage.objects;
create policy "Candidate avatars admin upload" on storage.objects
for insert to authenticated with check (
  bucket_id = 'candidate-avatars' and
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);
drop policy if exists "Candidate avatars admin update" on storage.objects;
create policy "Candidate avatars admin update" on storage.objects
for update to authenticated using (
  bucket_id = 'candidate-avatars' and
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
) with check (
  bucket_id = 'candidate-avatars' and
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);
drop policy if exists "Candidate avatars admin delete" on storage.objects;
create policy "Candidate avatars admin delete" on storage.objects
for delete to authenticated using (
  bucket_id = 'candidate-avatars' and
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);
