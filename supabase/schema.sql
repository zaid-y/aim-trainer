-- Valo Aim Trainer: database for accounts, synced progress and leaderboards.
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.

-- Each player's settings and custom scenarios (one row per account).
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (display_name ~ '^[A-Za-z0-9 _.\-]{2,20}$'),
  settings jsonb not null default '{}'::jsonb,
  customs jsonb not null default '[]'::jsonb,
  settings_t bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- Each player's run history, one row per scenario key (same shape as the game's local storage).
create table if not exists public.run_history (
  user_id uuid not null references auth.users on delete cascade,
  key text not null check (char_length(key) between 1 and 120),
  runs jsonb not null check (jsonb_typeof(runs) = 'array' and pg_column_size(runs) < 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Leaderboards: each player's best score per board (a scenario id, or daily:<date>:<id>).
create table if not exists public.scores (
  user_id uuid not null references auth.users on delete cascade,
  board text not null,
  score integer not null check (score between 0 and 1000000),
  accuracy real check (accuracy between 0 and 1),
  created_at timestamptz not null default now(),
  primary key (user_id, board)
);
create index if not exists scores_board_score on public.scores (board, score desc);

-- Row-level security: players only ever touch their own rows; scores are readable by everyone.
alter table public.profiles enable row level security;
alter table public.run_history enable row level security;
alter table public.scores enable row level security;

drop policy if exists "read own profile" on public.profiles;
drop policy if exists "insert own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read own profile" on public.profiles for select using (auth.uid() = id);
create policy "insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own history" on public.run_history;
create policy "own history" on public.run_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- No policies on scores: nobody reads or writes the table directly (that would expose account
-- ids). Scores go in through submit_score() and come out through the leaderboard view below.
drop policy if exists "scores are public" on public.scores;
revoke all on public.scores from anon, authenticated;

-- Submit a score: keeps the player's best and returns their best, rank and the board size.
create or replace function public.submit_score(p_board text, p_score integer, p_accuracy real)
returns table (best integer, rank bigint, total bigint)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_board !~ '^[a-z0-9]{1,24}$' and p_board !~ '^daily:[0-9]{4}-[0-9]{2}-[0-9]{2}:[a-z0-9]{1,24}$' then
    raise exception 'unknown board';
  end if;
  insert into scores (user_id, board, score, accuracy)
  values (auth.uid(), p_board, p_score, p_accuracy)
  on conflict (user_id, board) do update
    set score = excluded.score, accuracy = excluded.accuracy, created_at = now()
    where excluded.score > scores.score;
  return query
    select s.score,
           (select count(*) from scores x where x.board = p_board and x.score > s.score) + 1,
           (select count(*) from scores x where x.board = p_board)
    from scores s where s.user_id = auth.uid() and s.board = p_board;
end $$;
revoke all on function public.submit_score(text, integer, real) from public, anon;
grant execute on function public.submit_score(text, integer, real) to authenticated;

-- Your own best, rank and the board size (so you can see where you stand outside the top 50).
create or replace function public.my_rank(p_board text)
returns table (best integer, rank bigint, total bigint)
language sql stable security definer set search_path = public as $$
  select s.score,
         (select count(*) from scores x where x.board = p_board and x.score > s.score) + 1,
         (select count(*) from scores x where x.board = p_board)
  from scores s where s.user_id = auth.uid() and s.board = p_board;
$$;
revoke all on function public.my_rank(text) from public, anon;
grant execute on function public.my_rank(text) to authenticated;

-- What the leaderboard page reads: scores with the player's chosen name (never their email).
create or replace view public.leaderboard as
  select s.board, s.score, s.accuracy, s.created_at,
         coalesce(p.display_name, 'Anonymous') as name,
         (s.user_id = auth.uid()) as is_me
  from public.scores s
  left join public.profiles p on p.id = s.user_id;
grant select on public.leaderboard to anon, authenticated;

-- ===================================================================== community scenarios
-- Players publish scenarios they built in the editor (just the editor's settings); everyone can
-- browse and play them. Authors can unpublish their own. 50 published scenarios per player.
create table if not exists public.community_scenarios (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  params jsonb not null check (jsonb_typeof(params) = 'object' and pg_column_size(params) < 4000),
  plays integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists community_scenarios_created on public.community_scenarios (created_at desc);
create index if not exists community_scenarios_plays on public.community_scenarios (plays desc);
alter table public.community_scenarios enable row level security;

drop policy if exists "read own scenarios" on public.community_scenarios;
drop policy if exists "publish own scenarios" on public.community_scenarios;
drop policy if exists "unpublish own scenarios" on public.community_scenarios;
create policy "read own scenarios" on public.community_scenarios for select using (auth.uid() = author);
create policy "publish own scenarios" on public.community_scenarios for insert
  with check (auth.uid() = author and (select count(*) from public.community_scenarios x where x.author = auth.uid()) < 50);
create policy "unpublish own scenarios" on public.community_scenarios for delete using (auth.uid() = author);
revoke update on public.community_scenarios from anon, authenticated;

-- Count a play (anyone, signed in or not).
create or replace function public.count_play(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update community_scenarios set plays = plays + 1 where id = p_id;
$$;
revoke all on function public.count_play(uuid) from public;
grant execute on function public.count_play(uuid) to anon, authenticated;

-- What the community list reads: scenarios with the author's leaderboard name (never their id).
create or replace view public.community as
  select c.id, c.name, c.params, c.plays, c.created_at,
         coalesce(p.display_name, 'Anonymous') as author_name,
         (c.author = auth.uid()) as is_mine
  from public.community_scenarios c
  left join public.profiles p on p.id = c.author;
grant select on public.community to anon, authenticated;
