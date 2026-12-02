-- ExpatPreneurs Global: Pods and Industry Groups across the whole network.
--
-- Kristiane, 2 December 2026: Pods run across the whole community, so a
-- member in Lisbon can join a Pod with members in Dubai. The Pod Lead
-- leads the Pod and accepts new members into it, and has no say in any
-- Village. A Local Admin has no say in a Pod. Industry Groups work the
-- same way.
--
-- What changes:
--
--   1. A Pod no longer belongs to a Village. The column goes, from Pods
--      and from Pod proposals, and with it the Local Admin's right to
--      change a Pod.
--   2. Who leads a Pod or a Group is kept in one place, the lead on the
--      Pod or Group itself. The Pod Lead and Industry Lead roles follow it
--      by themselves: naming a lead gives the role for that Pod or Group,
--      replacing a lead ends the old one, and ending the role clears the
--      lead. The roles given against a Village before this are ended.
--   3. Members ask to join, and the lead accepts or declines. Nobody puts
--      themselves into a Pod or a Group any more, and a Pod never takes
--      more people than its size.
--   4. A Pod can have an end date.
--
-- Run after 0106_page_builder.sql. Safe to run more than once.

-- ------------------------------------------------------------ 1. no Village

drop policy if exists pods_write on pods;
create policy pods_write on pods
  for all using (is_global_admin() or lead_id = auth.uid())
  with check (is_global_admin() or lead_id = auth.uid());

alter table pods drop column if exists village_id;

drop policy if exists pod_proposals_read on pod_proposals;
create policy pod_proposals_read on pod_proposals
  for select using (proposer_id = auth.uid() or is_global_admin());

alter table pod_proposals drop column if exists village_id;

-- ------------------------------------------------------------ 4. an end date

alter table pods add column if not exists ends_on date;
-- Pods are read column by column (0075 keeps the WhatsApp link back), so
-- a new column has to be granted to be readable at all.
grant select (ends_on) on pods to anon, authenticated;

-- ------------------------------------------------------------ 2. one lead record

-- Naming a lead gives the role for that Pod or Group, and replacing one
-- ends the old one.
create or replace function sync_lead_role() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r app_role;
  s scope_kind;
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  if tg_table_name = 'pods' then
    r := 'pod_lead'; s := 'pod';
  else
    r := 'industry_lead'; s := 'group';
  end if;
  if tg_op = 'UPDATE' and old.lead_id is not distinct from new.lead_id then
    return new;
  end if;

  update member_roles
     set ended_at = now()
   where role = r and scope = s and scope_id = new.id and ended_at is null
     and profile_id is distinct from new.lead_id;

  if new.lead_id is not null then
    insert into member_roles (profile_id, role, scope, scope_id, review_on)
    values (new.lead_id, r, s, new.id, current_date + 365)
    on conflict (profile_id, role, scope, scope_id)
      do update set ended_at = null, starts_on = current_date, review_on = current_date + 365
      where member_roles.ended_at is not null;
  end if;
  return new;
end $$;

drop trigger if exists pods_lead_role on pods;
create trigger pods_lead_role after insert or update of lead_id on pods
  for each row execute function sync_lead_role();

drop trigger if exists groups_lead_role on industry_groups;
create trigger groups_lead_role after insert or update of lead_id on industry_groups
  for each row execute function sync_lead_role();

-- Ending the role, from Members and roles, clears the lead.
create or replace function clear_lead_on_role_end() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  if new.ended_at is not null and old.ended_at is null then
    if new.role = 'pod_lead' and new.scope = 'pod' then
      update pods set lead_id = null where id = new.scope_id and lead_id = new.profile_id;
    elsif new.role = 'industry_lead' and new.scope = 'group' then
      update industry_groups set lead_id = null where id = new.scope_id and lead_id = new.profile_id;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists roles_clear_lead on member_roles;
create trigger roles_clear_lead after update of ended_at on member_roles
  for each row execute function clear_lead_on_role_end();

-- A Pod or Group that is deleted takes its lead's role and its waiting
-- requests with it.
create or replace function tidy_after_thing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update member_roles set ended_at = now()
   where scope = (case when tg_table_name = 'pods' then 'pod' else 'group' end)::scope_kind
     and scope_id = old.id and ended_at is null;
  delete from join_requests
   where kind = (case when tg_table_name = 'pods' then 'pod' else 'group' end)
     and thing_id = old.id;
  return old;
end $$;

-- Bringing what is there into line: every lead holds the role for what
-- they lead, and the roles given against a Village, or for something
-- they no longer lead, end.
insert into member_roles (profile_id, role, scope, scope_id, review_on)
select p.lead_id, 'pod_lead', 'pod', p.id, current_date + 365
  from pods p where p.lead_id is not null
on conflict (profile_id, role, scope, scope_id)
  do update set ended_at = null where member_roles.ended_at is not null;

insert into member_roles (profile_id, role, scope, scope_id, review_on)
select g.lead_id, 'industry_lead', 'group', g.id, current_date + 365
  from industry_groups g where g.lead_id is not null
on conflict (profile_id, role, scope, scope_id)
  do update set ended_at = null where member_roles.ended_at is not null;

update member_roles r set ended_at = now()
 where r.ended_at is null and r.role = 'pod_lead'
   and (r.scope <> 'pod'
        or not exists (select 1 from pods p where p.id = r.scope_id and p.lead_id = r.profile_id));

update member_roles r set ended_at = now()
 where r.ended_at is null and r.role = 'industry_lead'
   and (r.scope <> 'group'
        or not exists (select 1 from industry_groups g where g.id = r.scope_id and g.lead_id = r.profile_id));

-- ------------------------------------------------------------ 3. asking to join

create table if not exists join_requests (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('pod', 'group')),
  thing_id    uuid not null,
  profile_id  uuid not null references profiles(id) on delete cascade,
  note        text,
  status      text not null default 'waiting' check (status in ('waiting', 'accepted', 'declined', 'withdrawn')),
  answer      text,
  decided_by  uuid references profiles(id) on delete set null,
  decided_at  timestamptz,
  created_at  timestamptz not null default now()
);
create unique index if not exists join_requests_one_waiting
  on join_requests (kind, thing_id, profile_id) where status = 'waiting';
create index if not exists join_requests_thing on join_requests (kind, thing_id, status);

-- Whether the person signed in leads this Pod or Group.
create or replace function leads_thing(k text, thing uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case k
    when 'pod' then exists (select 1 from pods where id = thing and lead_id = auth.uid())
    when 'group' then exists (select 1 from industry_groups where id = thing and lead_id = auth.uid())
    else false
  end
$$;

alter table join_requests enable row level security;

drop policy if exists join_requests_read on join_requests;
create policy join_requests_read on join_requests
  for select using (profile_id = auth.uid() or leads_thing(kind, thing_id) or is_global_admin());

drop policy if exists join_requests_ask on join_requests;
create policy join_requests_ask on join_requests
  for insert with check (profile_id = auth.uid() and is_paid() and status = 'waiting');

-- The member can withdraw their own; the lead and the Global team decide.
drop policy if exists join_requests_answer on join_requests;
create policy join_requests_answer on join_requests
  for update using (profile_id = auth.uid() or leads_thing(kind, thing_id) or is_global_admin())
  with check (profile_id = auth.uid() or leads_thing(kind, thing_id) or is_global_admin());

-- Now the trigger that tidies up after a deleted Pod or Group can refer
-- to the table.
drop trigger if exists pods_tidy on pods;
create trigger pods_tidy after delete on pods
  for each row execute function tidy_after_thing();
drop trigger if exists groups_tidy on industry_groups;
create trigger groups_tidy after delete on industry_groups
  for each row execute function tidy_after_thing();

-- Nobody puts themselves in any more. The lead adds the people they
-- accept, and the Global team can still add anyone.
drop policy if exists pod_members_join on pod_members;
drop policy if exists pod_members_lead_add on pod_members;
create policy pod_members_lead_add on pod_members
  for insert with check (exists (select 1 from pods p where p.id = pod_id and p.lead_id = auth.uid()));

drop policy if exists group_members_join on group_members;
drop policy if exists group_members_lead_add on group_members;
create policy group_members_lead_add on group_members
  for insert with check (exists (select 1 from industry_groups g where g.id = group_id and g.lead_id = auth.uid()));

-- A Pod never takes more people than its size.
create or replace function pod_has_room() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cap int;
  now_in int;
begin
  select capacity into cap from pods where id = new.pod_id;
  select count(*) into now_in from pod_members where pod_id = new.pod_id;
  if cap is not null and now_in >= cap then
    raise exception 'This Pod is full' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists pod_members_room on pod_members;
create trigger pod_members_room before insert on pod_members
  for each row execute function pod_has_room();
