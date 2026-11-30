-- The tester program.
--
-- Any member, at any level, can be made a Tester by the Global team. A
-- tester has one page, /testing, where they take test tasks, report what
-- happened in words and screenshots, and see how each report was judged.
-- A tester sees only their own reports. The Global team writes the tasks,
-- chooses who each one is for, and reviews every report.
--
-- The new role value is compared as text below, so this file can add it
-- and use it in one run.

alter type app_role add value if not exists 'tester';

create or replace function is_tester() returns boolean
language sql stable security definer set search_path = public as $$
  select is_in_place() and exists (
    select 1 from member_roles
    where profile_id = auth.uid() and role::text = 'tester' and ended_at is null
  )
$$;
grant execute on function is_tester() to authenticated;

comment on function is_tester() is
  'The person signed in holds the Tester role and is still part of the network.';

-- ------------------------------------------------------------ tasks

create table if not exists test_tasks (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 3 and 160),
  area          text,
  instructions  text not null,
  expected      text,
  start_path    text,
  priority      text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status        text not null default 'open' check (status in ('draft', 'open', 'closed')),
  for_everyone  boolean not null default true,
  due_on        date,
  created_by    uuid references profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table test_tasks is
  'A thing to test. Open tasks reach every tester when for_everyone is true, '
  'otherwise only the testers named in test_task_testers.';

create table if not exists test_task_testers (
  task_id     uuid not null references test_tasks(id) on delete cascade,
  profile_id  uuid not null references profiles(id) on delete cascade,
  primary key (task_id, profile_id)
);
create index if not exists test_task_testers_profile_idx on test_task_testers(profile_id);

-- ------------------------------------------------------------ runs

-- One tester's go at one task: taken, then submitted with a result, then
-- accepted or sent back for more.
create table if not exists test_runs (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null references test_tasks(id) on delete cascade,
  tester_id     uuid not null references profiles(id) on delete cascade,
  result        text check (result in ('passed', 'failed', 'blocked')),
  notes         text,
  steps         text,
  device        text,
  screenshots   text[] not null default '{}',
  taken_at      timestamptz not null default now(),
  submitted_at  timestamptz,
  review        text not null default 'waiting' check (review in ('waiting', 'accepted', 'needs_more')),
  review_note   text,
  reviewed_by   uuid references profiles(id) on delete set null,
  reviewed_at   timestamptz,
  updated_at    timestamptz not null default now(),
  unique (task_id, tester_id)
);
create index if not exists test_runs_tester_idx on test_runs(tester_id);
create index if not exists test_runs_review_idx on test_runs(review, submitted_at desc);

comment on column test_runs.screenshots is
  'Paths in the private tests bucket, each under the tester''s own id.';

-- A tester writes their own report and nothing else. Submitting again
-- puts it back in the queue; only the Global team decides on it.
create or replace function test_runs_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if is_global_admin() then
    return new;
  end if;
  new.task_id := old.task_id;
  new.tester_id := old.tester_id;
  new.taken_at := old.taken_at;
  new.reviewed_by := old.reviewed_by;
  new.reviewed_at := old.reviewed_at;
  new.review_note := old.review_note;
  if new.submitted_at is distinct from old.submitted_at and new.submitted_at is not null then
    new.review := 'waiting';
  else
    new.review := old.review;
  end if;
  return new;
end;
$$;

drop trigger if exists test_runs_guard on test_runs;
create trigger test_runs_guard before update on test_runs
  for each row execute function test_runs_guard();

-- ------------------------------------------------------------ who sees what

alter table test_tasks enable row level security;
alter table test_task_testers enable row level security;
alter table test_runs enable row level security;

-- A tester sees the open tasks meant for them, and any task they already
-- have a report on, even after it closes.
drop policy if exists test_tasks_read on test_tasks;
create policy test_tasks_read on test_tasks for select using (
  is_global_admin()
  or (
    is_tester() and (
      (status = 'open' and (
        for_everyone
        or exists (select 1 from test_task_testers a where a.task_id = test_tasks.id and a.profile_id = auth.uid())
      ))
      or exists (select 1 from test_runs r where r.task_id = test_tasks.id and r.tester_id = auth.uid())
    )
  )
);

drop policy if exists test_tasks_global on test_tasks;
create policy test_tasks_global on test_tasks for all
  using (is_global_admin()) with check (is_global_admin());

drop policy if exists test_task_testers_read on test_task_testers;
create policy test_task_testers_read on test_task_testers for select
  using (is_global_admin() or profile_id = auth.uid());

drop policy if exists test_task_testers_global on test_task_testers;
create policy test_task_testers_global on test_task_testers for all
  using (is_global_admin()) with check (is_global_admin());

drop policy if exists test_runs_read on test_runs;
create policy test_runs_read on test_runs for select
  using (tester_id = auth.uid() or is_global_admin());

-- Taking a task: only a tester, only for themselves, only an open task
-- that is meant for them.
drop policy if exists test_runs_take on test_runs;
create policy test_runs_take on test_runs for insert with check (
  tester_id = auth.uid()
  and is_tester()
  and exists (
    select 1 from test_tasks t
    where t.id = task_id and t.status = 'open'
      and (t.for_everyone or exists (
        select 1 from test_task_testers a where a.task_id = t.id and a.profile_id = auth.uid()
      ))
  )
);

drop policy if exists test_runs_write_own on test_runs;
create policy test_runs_write_own on test_runs for update
  using ((tester_id = auth.uid() and review <> 'accepted') or is_global_admin())
  with check (tester_id = auth.uid() or is_global_admin());

-- Giving a task back is only possible before anything was submitted.
drop policy if exists test_runs_give_back on test_runs;
create policy test_runs_give_back on test_runs for delete
  using ((tester_id = auth.uid() and submitted_at is null) or is_global_admin());

grant select, insert, update, delete on test_tasks, test_task_testers, test_runs to authenticated;

-- ------------------------------------------------------------ screenshots

-- Private: a screenshot can show other members' details. Each tester files
-- under their own id; the Global team can read every one to review it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tests', 'tests', false, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "testers upload screenshots" on storage.objects;
create policy "testers upload screenshots" on storage.objects
  for insert with check (
    bucket_id = 'tests' and (storage.foldername(name))[1] = auth.uid()::text and is_tester()
  );

drop policy if exists "testers and the Global team see screenshots" on storage.objects;
create policy "testers and the Global team see screenshots" on storage.objects
  for select using (
    bucket_id = 'tests' and ((storage.foldername(name))[1] = auth.uid()::text or is_global_admin())
  );

drop policy if exists "testers remove their screenshots" on storage.objects;
create policy "testers remove their screenshots" on storage.objects
  for delete using (
    bucket_id = 'tests' and (storage.foldername(name))[1] = auth.uid()::text
  );
