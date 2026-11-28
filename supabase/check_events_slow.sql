-- Read only. Why the Events page hangs for a signed in member.
--
-- Run the whole file in the Supabase SQL editor. It shows one table at
-- the end. Each step stops itself after 20 seconds, so nothing here can
-- hang the editor, and the timed queries run as you and change nothing.

drop table if exists events_check;
create temp table events_check (n serial, part text, line text);

do $$
declare
  r record;
  me uuid;
  parts text[] := '{}';
  lines text[] := '{}';
  i int;
begin
  -- 1. Anything waiting on a lock, and what holds it.
  for r in
    select blocked.pid as w, left(blocked.query, 100) as wq,
           blocking.pid as h, blocking.state as hs,
           now() - blocking.xact_start as hfor, left(blocking.query, 100) as hq
    from pg_stat_activity blocked
    join lateral unnest(pg_blocking_pids(blocked.pid)) as b(pid) on true
    join pg_stat_activity blocking on blocking.pid = b.pid
  loop
    insert into events_check (part, line) values ('1 lock',
      format('pid %s waits: %s | held by pid %s (%s, open %s): %s', r.w, r.wq, r.h, r.hs, r.hfor, r.hq));
  end loop;

  -- 2. Transactions open for more than a minute.
  for r in
    select pid, state, now() - xact_start as open_for, left(query, 140) as q
    from pg_stat_activity
    where xact_start < now() - interval '1 minute' and pid <> pg_backend_pid()
    order by xact_start
  loop
    insert into events_check (part, line) values ('2 long transaction',
      format('pid %s, %s, open %s: %s', r.pid, r.state, r.open_for, r.q));
  end loop;

  -- 3. The page's own queries, timed as you.
  select id into me from profiles where email = 'realexpatpreneur@gmail.com';
  perform set_config('request.jwt.claims',
    json_build_object('sub', me::text, 'role', 'authenticated')::text, true);
  perform set_config('statement_timeout', '20s', true);
  execute 'set local role authenticated';

  begin
    for r in execute
      'explain (analyze, format text)
       select id, slug, village_id, title, starts_at from events
       where status = ''published'' and starts_at >= now()
       order by starts_at limit 50'
    loop
      parts := parts || '3 events'::text; lines := lines || (r."QUERY PLAN")::text;
    end loop;
  exception when others then
    parts := parts || '3 events'::text; lines := lines || ('FAILED: ' || sqlerrm)::text;
  end;

  begin
    for r in execute
      'explain (analyze, format text)
       select event_id, status from event_registrations where profile_id = auth.uid()'
    loop
      parts := parts || '4 registrations'::text; lines := lines || (r."QUERY PLAN")::text;
    end loop;
  exception when others then
    parts := parts || '4 registrations'::text; lines := lines || ('FAILED: ' || sqlerrm)::text;
  end;

  begin
    for r in execute
      'explain (analyze, format text)
       select slug from pages where slug = ''events'' and status = ''live'''
    loop
      parts := parts || '5 page builder'::text; lines := lines || (r."QUERY PLAN")::text;
    end loop;
  exception when others then
    parts := parts || '5 page builder'::text; lines := lines || ('FAILED: ' || sqlerrm)::text;
  end;

  execute 'reset role';

  for i in 1 .. coalesce(array_length(parts, 1), 0) loop
    insert into events_check (part, line) values (parts[i], lines[i]);
  end loop;
end $$;

insert into events_check (part, line)
select '6 builder page', 'events page published with ' ||
       case when jsonb_typeof(blocks::jsonb) = 'array' then jsonb_array_length(blocks::jsonb) else 0 end || ' blocks'
from pages where slug = 'events' and status = 'live';

select part, line from events_check order by n;
