-- Which service an online event runs on
--
-- Events can now be in person, online, or both. The joining link stays
-- private until near the time (event_details), but which service it is,
-- Zoom, Google Meet, Microsoft Teams and so on, is not a secret, and
-- people want to know before they register. So the service's name is kept
-- in its own column that everyone can read, worked out from the link when
-- the event is saved.
--
-- Run in the Supabase SQL editor after 0101. Safe to run twice.

alter table events add column if not exists online_platform text;
grant select (online_platform) on events to anon, authenticated;

comment on column events.online_platform is
  'The service the joining link belongs to (Zoom, Google Meet, Microsoft Teams...). '
  'Readable by all; the link itself is served by event_details.';

-- Fill it in for events that already have a link.
update events set online_platform = case
  when online_url ~* '://([a-z0-9-]+\.)*zoom(gov)?\.(us|com)' then 'Zoom'
  when online_url ~* '://meet\.google\.com' then 'Google Meet'
  when online_url ~* '://([a-z0-9-]+\.)*teams\.(microsoft|live)\.com' then 'Microsoft Teams'
  when online_url ~* '://([a-z0-9-]+\.)*webex\.com' then 'Webex'
  when online_url ~* '://([a-z0-9-]+\.)*(youtube\.com|youtu\.be)' then 'YouTube Live'
  when online_url is not null and online_url <> '' then 'Online link'
end
where online_platform is null and online_url is not null and online_url <> '';

select
  exists (select 1 from information_schema.columns where table_name = 'events' and column_name = 'online_platform') as platform_column,
  (select count(*) from events where online_platform is not null) as events_with_a_service;
