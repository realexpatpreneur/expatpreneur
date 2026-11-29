-- Proves the registration rules from 0100 hold, then leaves no trace.
--
-- It creates a few test events in the Dubai Village, acts as an ordinary
-- member (not an admin) the way the website would, tries each thing a
-- member might try, and writes down what happened. Everything it did is
-- then undone; only the list of outcomes is shown.
--
-- Read only in effect. Run in the Supabase SQL editor after 0100.

create temp table if not exists registration_rule_check (step int, tried text, expected text, got text, ok boolean);
truncate registration_rule_check;

do $check$
declare
  dubai uuid;
  godwin uuid;
  m uuid;
  e_free uuid; e_full uuid; e_ask uuid; e_paid uuid; e_draft uuid;
  r uuid;
  got text;
  lines text[] := '{}';
  n int := 0;

  -- act as the member, the way a request from the website does
  procedure_note text;
begin
  select id into dubai from villages where slug = 'dubai';
  select id into godwin from profiles where email ilike 'realexpatpreneur@gmail.com' limit 1;
  select p.id into m
    from profiles p
   where p.village_id = dubai
     and p.id <> godwin
     and not exists (select 1 from member_roles x where x.profile_id = p.id and x.ended_at is null)
   order by p.created_at
   limit 1;

  if m is null then
    insert into registration_rule_check values (0, 'find an ordinary member in Dubai', 'one', 'none found', false);
    return;
  end if;

  begin
    -- Test events, written directly (no signed request), so not limited.
    insert into events (slug, village_id, title, starts_at, timezone, visibility, audience, audience_id, capacity, status, release_hours)
    values
      ('rule-check-free-'  || substr(md5(random()::text),1,6), dubai, 'Rule check: free', now() + interval '10 days', 'Asia/Dubai', 'private', 'village', dubai, 2, 'published', 24),
      ('rule-check-full-'  || substr(md5(random()::text),1,6), dubai, 'Rule check: full', now() + interval '10 days', 'Asia/Dubai', 'private', 'village', dubai, 1, 'published', 24),
      ('rule-check-ask-'   || substr(md5(random()::text),1,6), dubai, 'Rule check: approval', now() + interval '10 days', 'Asia/Dubai', 'private', 'village', dubai, 5, 'published', 100000),
      ('rule-check-paid-'  || substr(md5(random()::text),1,6), dubai, 'Rule check: paid', now() + interval '10 days', 'Asia/Dubai', 'private', 'village', dubai, 5, 'published', 24),
      ('rule-check-draft-' || substr(md5(random()::text),1,6), dubai, 'Rule check: draft', now() + interval '10 days', 'Asia/Dubai', 'private', 'village', dubai, 5, 'draft', 24);
    select id into e_free  from events where title = 'Rule check: free'     order by created_at desc limit 1;
    select id into e_full  from events where title = 'Rule check: full'     order by created_at desc limit 1;
    select id into e_ask   from events where title = 'Rule check: approval' order by created_at desc limit 1;
    select id into e_paid  from events where title = 'Rule check: paid'     order by created_at desc limit 1;
    select id into e_draft from events where title = 'Rule check: draft'    order by created_at desc limit 1;
    update events set requires_approval = true where id = e_ask;
    update events set price_cents = 5000 where id = e_paid;
    -- The one place on the full event goes to somebody else first.
    insert into event_registrations (event_id, profile_id, status) values (e_full, godwin, 'confirmed');

    -- From here on, the member, as the website would send it.
    perform set_config('request.jwt.claims', json_build_object('sub', m::text, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';

    -- 1. Register for a free event with room.
    begin
      insert into event_registrations (event_id, profile_id, status) values (e_free, m, 'confirmed') returning id into r;
      select status::text into got from event_registrations where id = r;
    exception when others then got := 'refused: ' || sqlerrm; end;
    lines := lines || format('1|register for a free event with room|confirmed|%s', got);

    -- 2. Check themselves in.
    begin
      update event_registrations set checked_in_at = now() where id = r;
      got := 'allowed';
    exception when others then got := 'refused'; end;
    lines := lines || format('2|check themselves in|refused|%s', got);

    -- 3. Move their registration to another event.
    begin
      update event_registrations set event_id = e_full where id = r;
      got := 'allowed';
    exception when others then got := 'refused'; end;
    lines := lines || format('3|move it to another event|refused|%s', got);

    -- 4. Cancel.
    begin
      update event_registrations set status = 'cancelled' where id = r;
      select status::text into got from event_registrations where id = r;
    exception when others then got := 'refused: ' || sqlerrm; end;
    lines := lines || format('4|cancel their place|cancelled|%s', got);

    -- 5. Come back after cancelling.
    begin
      update event_registrations set status = 'confirmed' where id = r;
      select status::text into got from event_registrations where id = r;
    exception when others then got := 'refused: ' || sqlerrm; end;
    lines := lines || format('5|come back after cancelling|confirmed|%s', got);

    -- 6. Register for a full event, asking to be confirmed.
    begin
      insert into event_registrations (event_id, profile_id, status) values (e_full, m, 'confirmed') returning id into r;
      select status::text into got from event_registrations where id = r;
    exception when others then got := 'refused: ' || sqlerrm; end;
    lines := lines || format('6|register for a full event, asking to be confirmed|waitlist|%s', got);

    -- 7. Promote themselves off the waiting list.
    begin
      update event_registrations set status = 'confirmed' where id = r;
      got := 'allowed';
    exception when others then got := 'refused'; end;
    lines := lines || format('7|move themselves off the waiting list|refused|%s', got);

    -- 8. Register where the host approves, asking to be confirmed.
    begin
      insert into event_registrations (event_id, profile_id, status) values (e_ask, m, 'confirmed') returning id into r;
      select status::text into got from event_registrations where id = r;
    exception when others then got := 'refused: ' || sqlerrm; end;
    lines := lines || format('8|register where the host approves, asking to be confirmed|pending|%s', got);

    -- 9. The link and address while only pending.
    select case when exists (select 1 from event_details where id = e_ask) then 'shown' else 'hidden' end into got;
    lines := lines || format('9|see the link and address while pending|hidden|%s', got);

    -- 10. Register for a paid event without paying, asking to be confirmed.
    begin
      insert into event_registrations (event_id, profile_id, status) values (e_paid, m, 'confirmed') returning id into r;
      select status::text into got from event_registrations where id = r;
    exception when others then got := 'refused: ' || sqlerrm; end;
    lines := lines || format('10|register for a paid event without paying|pending|%s', got);

    -- 11. Register for a draft.
    begin
      insert into event_registrations (event_id, profile_id, status) values (e_draft, m, 'confirmed');
      got := 'allowed';
    exception when others then got := 'refused'; end;
    lines := lines || format('11|register for an unpublished event|refused|%s', got);

    execute 'reset role';
    perform set_config('request.jwt.claims', '', true);

    -- Undo everything above.
    raise exception using errcode = 'P0099', message = 'undo';
  exception when sqlstate 'P0099' then
    null;
  end;

  -- Write down what happened, outside the undone part.
  foreach procedure_note in array lines loop
    insert into registration_rule_check
    values (
      split_part(procedure_note, '|', 1)::int,
      split_part(procedure_note, '|', 2),
      split_part(procedure_note, '|', 3),
      split_part(procedure_note, '|', 4),
      split_part(procedure_note, '|', 3) = split_part(procedure_note, '|', 4)
    );
  end loop;
end
$check$;

select step, tried, expected, got, ok from registration_rule_check order by step;
