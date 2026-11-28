-- Members suggest resources
--
-- The library is meant to hold what members worked out, but only Local
-- Admins and the Global team could add to it. Now any member in place
-- can suggest a guide, template or recording for their own Village. It
-- waits, unseen by other members, until a Local Admin of that Village
-- (or the Global team) puts it in the library or turns it down.
--
-- Run in the Supabase SQL editor. Safe to run twice.

alter table resources add column if not exists status text not null default 'live';
alter table resources drop constraint if exists resources_status_check;
alter table resources add constraint resources_status_check
  check (status in ('suggested', 'live'));

comment on column resources.status is
  'live is in the library. suggested came from a member and waits for a '
  'Local Admin of its Village, or the Global team, to put it in.';

-- Members read only what is live, plus their own suggestions. Admins of
-- the Village read everything in it, as before.
drop policy if exists resources_read on resources;
create policy resources_read on resources
  for select using (
    is_admin(village_id)
    or (
      is_member()
      and (
        (status = 'live' and (all_villages or village_id = my_village() or is_paid()))
        or created_by = auth.uid()
      )
    )
  );

-- A member suggests for their own Village only, under their own name,
-- and only ever as a suggestion. Putting it live stays with the admins,
-- whose rule (resources_write) is unchanged.
drop policy if exists resources_suggest on resources;
create policy resources_suggest on resources
  for insert with check (
    is_member()
    and created_by = auth.uid()
    and status = 'suggested'
    and village_id = my_village()
    and all_villages = false
  );

-- Column grants, where the table carries them, so a member's insert of
-- these columns is allowed and the status can be read back.
grant select (status) on resources to authenticated;
grant insert (village_id, kind, title, description, url, all_villages, created_by, status)
  on resources to authenticated;
