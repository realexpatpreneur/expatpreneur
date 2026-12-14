-- ExpatPreneurs Global: removes everything test_village_for_videos.sql
-- made, and everything made by or for the TEST people while filming: posts,
-- replies, messages, sign ups, requests, the TEST Village, its Circle, the
-- TEST Pod, Group, business, job and course, the TEST people and their
-- sign in accounts.
--
-- It works out what to delete from the database's own links, so rows made
-- during filming go too. Safe to run more than once.

do $$
declare
  ids uuid[] := array[
    -- the people
    '7e570000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000002',
    '7e570000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000004',
    '7e570000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000006',
    '7e570000-0000-4000-8000-000000000007', '7e570000-0000-4000-8000-000000000008',
    -- the Village, Circle, Pod, Group, business, job, course and events
    '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1',
    '7e570000-0000-4000-8000-0000000000b1', '7e570000-0000-4000-8000-0000000000b2',
    '7e570000-0000-4000-8000-0000000000a2', '7e570000-0000-4000-8000-0000000000a3',
    '7e570000-0000-4000-8000-0000000000d1', '7e570000-0000-4000-8000-0000000000f1',
    '7e570000-0000-4000-8000-0000000000f2'
  ]::uuid[];
  r record;
  pass int;
  gone bigint;
  total bigint;
begin
  -- Things made while filming (a new course, event, ask, Pod) are found
  -- by who made them or where they are, and added to the list first.
  ids := ids
    || coalesce((select array_agg(id) from courses where educator_id = any(ids)), '{}')
    || coalesce((select array_agg(id) from events where village_id = any(ids) or host_id = any(ids)), '{}')
    || coalesce((select array_agg(id) from asks where author_id = any(ids) or village_id = any(ids)), '{}')
    || coalesce((select array_agg(id) from pods where lead_id = any(ids)), '{}')
    || coalesce((select array_agg(id) from industry_groups where lead_id = any(ids)), '{}')
    || coalesce((select array_agg(id) from businesses where owner_id = any(ids)), '{}')
    || coalesce((select array_agg(id) from circles where village_id = any(ids)), '{}');

  -- Roles given for a TEST place, to anybody, and requests to join one.
  delete from member_roles where scope_id = any(ids) or profile_id = any(ids);
  delete from join_requests where thing_id = any(ids) or profile_id = any(ids);

  -- Every row that points at one of them, in as many passes as the links
  -- need; a row still held by another is left for the next pass.
  for pass in 1..8 loop
    total := 0;
    for r in
      select c.conrelid::regclass as tbl, a.attname as col
        from pg_constraint c
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
       where c.contype = 'f'
         and c.connamespace = 'public'::regnamespace
         and c.confrelid in ('profiles'::regclass, 'villages'::regclass, 'circles'::regclass, 'pods'::regclass,
                             'industry_groups'::regclass, 'courses'::regclass, 'events'::regclass, 'asks'::regclass,
                             'businesses'::regclass, 'jobs'::regclass)
    loop
      begin
        execute format('delete from %s where %I = any($1)', r.tbl, r.col) using ids;
        get diagnostics gone = row_count;
        total := total + gone;
      exception when foreign_key_violation then
        null;
      end;
    end loop;
    exit when total = 0;
  end loop;

  delete from courses where id = any(ids);
  delete from events where id = any(ids);
  delete from pods where id = any(ids);
  delete from industry_groups where id = any(ids);
  delete from circles where id = any(ids);
  delete from profiles where id = any(ids);
  delete from villages where id = any(ids);
  delete from auth.users where id = any(ids);
end $$;

-- What is left (should be nothing).
select 'profiles' as what, count(*) from profiles where id::text like '7e570000-0000-4000-8000-%'
union all select 'sign in accounts', count(*) from auth.users where id::text like '7e570000-0000-4000-8000-%'
union all select 'TEST Village', count(*) from villages where slug = 'test-village';
