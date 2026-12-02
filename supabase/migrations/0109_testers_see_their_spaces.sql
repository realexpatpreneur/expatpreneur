-- ExpatPreneurs Global: testers see the tasks for the spaces they work in.
--
-- A task's area starts with who tests it: "Member · Visual flow",
-- "Local Admin · Functionality". A tester now sees a task meant for every
-- tester only when that level is theirs:
--
--   Global Admin              every level
--   Local Admin               Local Admin and Educator
--   Educator                  Educator
--   Pod Lead, Industry Lead   Pods and Groups
--   anybody else              Visitor and Member
--
-- Somebody with two of these roles sees both sets. A task given to chosen
-- testers reaches exactly those testers, whatever their level, and a
-- task without a level reaches every tester, as before.
--
-- Run after 0108_circle_hosts.sql. Safe to run more than once.

create or replace function tester_levels() returns text[]
language sql stable security definer set search_path = public as $$
  select case
    when is_global_admin()
      then array['Visitor', 'Member', 'Local Admin', 'Educator', 'Pods and Groups', 'Global Admin']
    else coalesce(
      nullif(
        array(
          select distinct l
            from member_roles r
            cross join lateral unnest(
              case r.role::text
                when 'local_admin' then array['Local Admin', 'Educator']
                when 'educator' then array['Educator']
                when 'pod_lead' then array['Pods and Groups']
                when 'industry_lead' then array['Pods and Groups']
                else array[]::text[]
              end
            ) as l
           where r.profile_id = auth.uid() and r.ended_at is null
        ),
        '{}'
      ),
      array['Visitor', 'Member']
    )
  end
$$;

-- The level a task is for, read from the start of its area.
create or replace function task_level(area text) returns text
language sql immutable as $$
  select trim(split_part(coalesce(area, ''), '·', 1))
$$;

-- Whether a task meant for every tester is meant for the one signed in.
create or replace function task_is_for_me(area text) returns boolean
language sql stable security definer set search_path = public as $$
  select task_level(area) = any (tester_levels())
      or task_level(area) not in ('Visitor', 'Member', 'Local Admin', 'Educator', 'Pods and Groups', 'Global Admin')
$$;

grant execute on function tester_levels() to authenticated;
grant execute on function task_level(text) to authenticated;
grant execute on function task_is_for_me(text) to authenticated;

drop policy if exists test_tasks_read on test_tasks;
create policy test_tasks_read on test_tasks for select using (
  is_global_admin()
  or (
    is_tester() and (
      (status = 'open' and (
        (for_everyone and task_is_for_me(area))
        or exists (select 1 from test_task_testers a where a.task_id = test_tasks.id and a.profile_id = auth.uid())
      ))
      or exists (select 1 from test_runs r where r.task_id = test_tasks.id and r.tester_id = auth.uid())
    )
  )
);

drop policy if exists test_runs_take on test_runs;
create policy test_runs_take on test_runs for insert with check (
  tester_id = auth.uid()
  and is_tester()
  and exists (
    select 1 from test_tasks t
    where t.id = task_id and t.status = 'open'
      and ((t.for_everyone and task_is_for_me(t.area)) or exists (
        select 1 from test_task_testers a where a.task_id = t.id and a.profile_id = auth.uid()
      ))
  )
);
