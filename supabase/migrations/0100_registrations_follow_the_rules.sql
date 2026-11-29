-- Registrations follow the event's rules
--
-- Until now the only thing the database asked when somebody registered
-- was whether the event was open to them. Everything else was left to
-- the form, and the form sent the answer itself: it posted the status it
-- wanted. So anybody who sent their own request could
--   - be confirmed on a full event, past its capacity,
--   - be confirmed on an event where the host approves each person,
--   - be confirmed on a paid event without paying,
--   - and, through the update rule (with check true), change their own
--     row to any status, any event, or anybody else's name.
-- A member who cancelled could also never come back: the row stayed, and
-- registering again was refused as a duplicate. And since 0074, nobody
-- could register at all (see below).
--
-- From here the database decides. For everybody who is not running the
-- event (the host, an admin of its Village, or the site's own server):
--   - Registering lands on: the waiting list if the event is full; a
--     pending place if the host approves people or the event is paid
--     (Stripe's confirmation or the host turns that into a place); a
--     confirmed place otherwise.
--   - Only a published event that has not finished takes registrations.
--   - On their own registration a member may cancel, come back after
--     cancelling (decided afresh, as above), and change their note.
--     Nothing else: no moving off the waiting list or out of a request
--     into a place, which is for the queue and the host.
-- Places are counted under a lock, so two people cannot take the last
-- seat at the same moment.
--
-- And the Zoom link and full address now go to people whose place is
-- confirmed, plus the event's host. A pending row is a request or an
-- unpaid checkout, not a place.
--
-- Run in the Supabase SQL editor after 0099. Safe to run twice.

-- ------------------------------------------- nobody could register
-- Since 0074 no member has been able to register for anything. The rule
-- for a member registering asks can_attend(e), which takes the whole event
-- row, and 0074 rightly took back the Zoom link and address columns from
-- members, so reading the whole row is refused: every registration and
-- every ticket hold failed with "permission denied for table events". The
-- question is now asked by a function that reads the row itself.

create or replace function can_attend_event(p_event uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select can_attend(e) from events e where e.id = p_event), false)
$$;
grant execute on function can_attend_event(uuid) to anon, authenticated;

drop policy if exists registrations_insert_member on event_registrations;
create policy registrations_insert_member on event_registrations
  for insert with check (
    profile_id = auth.uid() and can_attend_event(event_id)
  );

-- ------------------------------------------------------- places taken
-- The page counted places from the guest list a member can see, which is
-- only their own row when the host keeps the list private, so a private
-- event never looked full. This counts every confirmed place.

create or replace function event_places_taken(p_event uuid)
returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int
    from event_registrations
   where event_id = p_event and status = 'confirmed'
$$;
grant execute on function event_places_taken(uuid) to anon, authenticated;

-- ------------------------------------------------------- the rules

create or replace function event_registration_rules()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  e events;
  me uuid := auth.uid();
  price int;
  taken int;
  decided registration_status;
begin
  select * into e from events where id = new.event_id;
  if not found then
    raise exception 'That event does not exist.' using errcode = 'P0001';
  end if;

  -- Whoever runs the event, the site's own server, and work done directly
  -- in the database (no signed request at all) are not limited. Not
  -- current_user: inside this function that is always its owner.
  if coalesce(auth.role(), '') = 'service_role'
     or coalesce(current_setting('request.jwt.claims', true), '') = ''
     or is_admin(e.village_id)
     or (me is not null and e.host_id = me) then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    -- Only your own registration, and only these parts of it.
    if old.profile_id is distinct from me
       or new.profile_id is distinct from old.profile_id
       or new.event_id is distinct from old.event_id
       or new.guest_email is distinct from old.guest_email
       or new.guest_name is distinct from old.guest_name
       or new.is_visitor is distinct from old.is_visitor
       or new.checked_in_at is distinct from old.checked_in_at then
      raise exception 'Only your own place can be changed, and only by cancelling or coming back.'
        using errcode = '42501';
    end if;

    if new.status = old.status then
      return new; -- a note or a dietary line
    end if;
    if new.status = 'cancelled' then
      return new; -- anybody may give up their place
    end if;
    if old.status = 'declined' then
      raise exception 'The host has said no to this one.' using errcode = '42501';
    end if;
    -- Only somebody who had cancelled comes back, and they are decided
    -- afresh below, like a new registration. Nobody moves themselves from
    -- the waiting list or a request into a place: the queue and the host
    -- do that.
    if old.status <> 'cancelled' or new.status not in ('confirmed', 'pending', 'waitlist') then
      raise exception 'That is not a change you can make.' using errcode = '42501';
    end if;
  else
    new.checked_in_at := null;
    if new.status not in ('confirmed', 'pending', 'waitlist') then
      new.status := 'confirmed';
    end if;
  end if;

  if e.status <> 'published' then
    raise exception 'This event is not taking registrations.' using errcode = 'P0001';
  end if;
  if coalesce(e.ends_at, e.starts_at + interval '3 hours') < now() then
    raise exception 'This event has already happened.' using errcode = 'P0001';
  end if;

  -- One at a time per event, so the last place goes to one person.
  perform pg_advisory_xact_lock(hashtext('event-places:' || e.id::text));
  taken := event_places_taken(e.id);

  price := case
    when new.profile_id is not null and is_paid() and e.member_price_cents is not null
      then e.member_price_cents
    else e.price_cents
  end;

  if new.status = 'waitlist' and e.waitlist then
    decided := 'waitlist';
  elsif taken >= e.capacity then
    if not e.waitlist then
      raise exception 'This event is full.' using errcode = 'P0001';
    end if;
    decided := 'waitlist';
  elsif price > 0 or e.requires_approval then
    decided := 'pending';
  else
    decided := 'confirmed';
  end if;

  new.status := decided;
  return new;
end;
$$;

drop trigger if exists event_registrations_follow_the_rules on event_registrations;
create trigger event_registrations_follow_the_rules
  before insert or update on event_registrations
  for each row execute function event_registration_rules();

-- The update rule let a member write anything into their own row. The
-- trigger now says what may change; the rule keeps to whose row it is.
drop policy if exists registrations_update on event_registrations;
create policy registrations_update on event_registrations
  for update using (
    profile_id = auth.uid()
    or exists (select 1 from events e where e.id = event_id and (is_admin(e.village_id) or e.host_id = auth.uid()))
  ) with check (
    profile_id = auth.uid()
    or exists (select 1 from events e where e.id = event_id and (is_admin(e.village_id) or e.host_id = auth.uid()))
  );

-- ------------------------------------------------- the link and address
-- To whoever runs it, its host, and people whose place is confirmed, once
-- release_hours has come round. Pending is a request or an unpaid
-- checkout, so it no longer qualifies.

create or replace view event_details as
select
  e.id,
  e.slug,
  e.online_url,
  e.address
from events e
where
  is_admin(e.village_id)
  or e.host_id = auth.uid()
  or (
    e.starts_at - make_interval(hours => e.release_hours) <= now()
    and exists (
      select 1
      from event_registrations r
      where r.event_id = e.id
        and r.profile_id = auth.uid()
        and r.status = 'confirmed'
    )
  );

alter view event_details set (security_invoker = off);

-- ------------------------------------------------------------- the check
select
  exists (select 1 from pg_proc where proname = 'can_attend_event') as members_can_register,
  exists (select 1 from pg_trigger where tgname = 'event_registrations_follow_the_rules') as rules_in_place,
  exists (select 1 from pg_proc where proname = 'event_places_taken') as places_counted,
  (select pg_get_viewdef('event_details'::regclass) like '%''confirmed''%'
      and pg_get_viewdef('event_details'::regclass) not like '%''pending''%') as link_for_confirmed_only,
  (select count(*) from event_registrations) as registrations_today;
