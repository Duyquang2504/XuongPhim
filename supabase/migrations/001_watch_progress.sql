-- Run once in the Supabase SQL Editor.
create table public.watch_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  movie_slug text not null check (movie_slug ~ '^[a-z0-9-]+$' and length(movie_slug) <= 200),
  title text not null check (length(title) <= 500),
  episode integer not null check (episode >= 0),
  server integer not null check (server >= 0),
  episode_name text not null check (length(episode_name) <= 200),
  position double precision not null default 0 check (position >= 0 and position < 1000000),
  duration double precision not null default 0 check (duration >= 0 and duration < 1000000),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, movie_slug)
);
alter table public.watch_progress enable row level security;
revoke all on public.watch_progress from anon;
grant select, insert, update, delete on public.watch_progress to authenticated;
create policy "Read own progress" on public.watch_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own progress" on public.watch_progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own progress" on public.watch_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own progress" on public.watch_progress for delete to authenticated using ((select auth.uid()) = user_id);
create index watch_progress_recent on public.watch_progress (user_id, updated_at desc);
