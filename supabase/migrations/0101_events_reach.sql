-- Events reach further: repeating events and calendar feeds
--
-- 1. Repeating events. An event created to repeat (every week, every two
--    weeks, every month) is saved as one event per date, all sharing a
--    series_id, so each date keeps its own guest list and can be changed
--    or called off on its own, and the pages can show the other dates.
--
-- 2. A personal calendar feed. Each member can subscribe, once, from
--    Google Calendar, Apple Calendar or Outlook, to a feed of their events
--    that keeps itself up to date. The feed address carries a private
--    token instead of a login, because calendar apps cannot sign in. The
--    token lives in its own table that nobody can read but its owner, and
--    the owner can replace it, which switches the old address off.
--
-- Run in the Supabase SQL editor after 0100. Safe to run twice.

-- ------------------------------------------------------------ series

alter table events add column if not exists series_id uuid;
create index if not exists events_series_idx on events (series_id) where series_id is not null;
grant select (series_id) on events to anon, authenticated;

comment on column events.series_id is
  'Shared by every date of a repeating event. Null for a one-off.';

-- --------------------------------------------------------- calendar feeds

create table if not exists calendar_feeds (
  profile_id uuid primary key references profiles(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

alter table calendar_feeds enable row level security;
revoke all on calendar_feeds from anon, authenticated;

drop policy if exists calendar_feeds_own on calendar_feeds;
create policy calendar_feeds_own on calendar_feeds
  for select using (profile_id = auth.uid());
grant select on calendar_feeds to authenticated;

-- The signed-in member's token, made the first time it is asked for.
create or replace function my_calendar_token()
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  t uuid;
begin
  if auth.uid() is null then
    return null;
  end if;
  insert into calendar_feeds (profile_id) values (auth.uid())
  on conflict (profile_id) do nothing;
  select token into t from calendar_feeds where profile_id = auth.uid();
  return t;
end;
$$;
revoke all on function my_calendar_token() from public, anon;
grant execute on function my_calendar_token() to authenticated;

-- A new token, which switches the old feed address off.
create or replace function reset_my_calendar_token()
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  t uuid;
begin
  if auth.uid() is null then
    return null;
  end if;
  insert into calendar_feeds (profile_id) values (auth.uid())
  on conflict (profile_id) do update set token = gen_random_uuid(), created_at = now()
  returning token into t;
  return t;
end;
$$;
revoke all on function reset_my_calendar_token() from public, anon;
grant execute on function reset_my_calendar_token() to authenticated;

-- ------------------------------------------------------------- the check
select
  exists (select 1 from information_schema.columns where table_name = 'events' and column_name = 'series_id') as series_ready,
  exists (select 1 from pg_tables where tablename = 'calendar_feeds') as feeds_ready,
  exists (select 1 from pg_proc where proname = 'my_calendar_token') as token_ready,
  (select relrowsecurity from pg_class where relname = 'calendar_feeds') as feeds_private;
