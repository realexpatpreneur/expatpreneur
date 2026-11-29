-- Talking to guests: messages, invitations and feedback
--
-- 1. Messages. Whoever runs an event can write to its guests: everyone
--    going, the waiting list, or everybody registered. Each message is
--    kept, so the host sees what was said and to how many.
-- 2. Invitations. The host invites people by email. Each address is kept
--    once per event, so nobody is invited twice and the host sees who has
--    since registered.
-- 3. Feedback. After the event, guests are asked how it went: a rating
--    out of five and a line or two. One answer per registration. The host
--    sees the average and the comments.
--
-- Only whoever runs the event (an admin of its Village, or its host) reads
-- any of this. Writing happens through the site's own server, which checks
-- who is writing first, so there are no insert rules for members here.
--
-- Run in the Supabase SQL editor after 0102. Safe to run twice.

-- Who runs an event: an admin of its Village, or its host.
create or replace function runs_event(p_event uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select is_admin(e.village_id) or (auth.uid() is not null and e.host_id = auth.uid())
      from events e where e.id = p_event
  ), false)
$$;
grant execute on function runs_event(uuid) to authenticated;

-- ------------------------------------------------------------- messages

create table if not exists event_messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  sender_id uuid references profiles(id) on delete set null,
  audience text not null check (audience in ('going', 'waiting', 'everyone')),
  subject text not null,
  body text not null,
  sent_count int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists event_messages_event_idx on event_messages (event_id, created_at desc);

alter table event_messages enable row level security;
revoke all on event_messages from anon, authenticated;
grant select on event_messages to authenticated;
drop policy if exists event_messages_read on event_messages;
create policy event_messages_read on event_messages for select using (runs_event(event_id));

-- ----------------------------------------------------------- invitations

create table if not exists event_invites (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  email citext not null,
  invited_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (event_id, email)
);

alter table event_invites enable row level security;
revoke all on event_invites from anon, authenticated;
grant select on event_invites to authenticated;
drop policy if exists event_invites_read on event_invites;
create policy event_invites_read on event_invites for select using (runs_event(event_id));

-- -------------------------------------------------------------- feedback

create table if not exists event_feedback (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  registration_id uuid not null unique references event_registrations(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
create index if not exists event_feedback_event_idx on event_feedback (event_id);

alter table event_feedback enable row level security;
revoke all on event_feedback from anon, authenticated;
grant select on event_feedback to authenticated;
drop policy if exists event_feedback_read on event_feedback;
create policy event_feedback_read on event_feedback for select using (runs_event(event_id));

-- ------------------------------------------------------------- the check
select
  exists (select 1 from pg_proc where proname = 'runs_event') as who_runs_it,
  exists (select 1 from pg_tables where tablename = 'event_messages') as messages_ready,
  exists (select 1 from pg_tables where tablename = 'event_invites') as invites_ready,
  exists (select 1 from pg_tables where tablename = 'event_feedback') as feedback_ready;
