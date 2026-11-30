-- Message alerts on every device.
--
-- 1. Notifications are sent live to the member they belong to, so an open
--    tab or phone can sound a tone the moment a message lands. Realtime
--    applies the existing notifications_own policy, so a member only ever
--    hears about their own.
-- 2. Each browser or phone a member turns alerts on for keeps one push
--    subscription, so a message can reach them with the app closed.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

create table if not exists push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references profiles(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  device      text,
  created_at  timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists push_subscriptions_profile_idx on push_subscriptions(profile_id);

alter table push_subscriptions enable row level security;

drop policy if exists push_subscriptions_own on push_subscriptions;
create policy push_subscriptions_own on push_subscriptions
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
