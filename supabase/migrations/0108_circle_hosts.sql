-- ExpatPreneurs Global: a Circle Host hosts a Circle.
--
-- The Circle Host role was given against a Village, while Leader tools
-- looks for the Circle the role is for, so a Circle Host given the role
-- from the Global side found Leader tools empty. And a Circle has always
-- had a host column that nothing filled in.
--
-- Now a Circle Host is the host named on the Circle, the same way a Pod
-- Lead is the lead named on the Pod: naming a host gives the role for
-- that Circle, replacing a host ends the old one, and ending the role
-- clears the host.
--
-- Who leads or hosts is the Global team's to decide. The database now
-- holds to that for Circles, Pods and Industry Groups alike: only the
-- Global team can change who hosts or leads one (a Local Admin can still
-- edit their Village's Circles, and a lead their own Pod, in every other
-- way).
--
-- The Circle Host roles given against a Village are moved to the Circle
-- the person is in, when that Circle is in the same Village and has no
-- host yet. Any left over keep working as before and show as "no Circle
-- chosen" in Members and roles, to be given again for a Circle.
--
-- Run after 0107_pods_and_groups.sql. Safe to run more than once.

-- ------------------------------------------------------------ the Circle's host

create or replace function sync_host_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.host_id is not distinct from new.host_id then
    return new;
  end if;
  -- Signed in and not the Global team: refused. The SQL editor and the
  -- service connection have nobody signed in, and go through.
  if auth.uid() is not null and not is_global_admin() then
    raise exception 'Only the Global team names a Circle Host' using errcode = '42501';
  end if;

  update member_roles
     set ended_at = now()
   where role = 'circle_host' and scope = 'circle' and scope_id = new.id and ended_at is null
     and profile_id is distinct from new.host_id;

  if new.host_id is not null then
    insert into member_roles (profile_id, role, scope, scope_id, review_on)
    values (new.host_id, 'circle_host', 'circle', new.id, current_date + 365)
    on conflict (profile_id, role, scope, scope_id)
      do update set ended_at = null, starts_on = current_date, review_on = current_date + 365
      where member_roles.ended_at is not null;
  end if;
  return new;
end $$;

drop trigger if exists circles_host_role on circles;
create trigger circles_host_role after insert or update of host_id on circles
  for each row execute function sync_host_role();

-- The same rule for who leads a Pod or a Group.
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
  if auth.uid() is not null and not is_global_admin() then
    raise exception 'Only the Global team names a lead' using errcode = '42501';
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

-- Ending a role clears the host or the lead.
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
    elsif new.role = 'circle_host' and new.scope = 'circle' then
      update circles set host_id = null where id = new.scope_id and host_id = new.profile_id;
    end if;
  end if;
  return new;
end $$;

-- A Circle that is deleted ends its host's role.
create or replace function tidy_after_circle() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update member_roles set ended_at = now()
   where scope = 'circle' and scope_id = old.id and ended_at is null;
  return old;
end $$;

drop trigger if exists circles_tidy on circles;
create trigger circles_tidy after delete on circles
  for each row execute function tidy_after_circle();

-- ------------------------------------------------------------ bringing it into line

-- Hosts already named on a Circle hold the role for it.
insert into member_roles (profile_id, role, scope, scope_id, review_on)
select c.host_id, 'circle_host', 'circle', c.id, current_date + 365
  from circles c where c.host_id is not null
on conflict (profile_id, role, scope, scope_id)
  do update set ended_at = null where member_roles.ended_at is not null;

-- A Circle Host given the role against a Village hosts the Circle they
-- are in, when it is in that Village and has nobody yet. One host per
-- Circle: where two would claim the same one, the earlier role wins.
with claims as (
  select distinct on (p.circle_id) p.circle_id, r.profile_id, r.id as role_id
    from member_roles r
    join profiles p on p.id = r.profile_id
    join circles c on c.id = p.circle_id
   where r.ended_at is null
     and r.role = 'circle_host'
     and r.scope <> 'circle'
     and c.village_id = r.scope_id
     and c.host_id is null
   order by p.circle_id, r.starts_on, r.created_at
),
named as (
  update circles c set host_id = claims.profile_id
    from claims where c.id = claims.circle_id
  returning c.id
)
update member_roles r set ended_at = now()
  from claims
 where r.id = claims.role_id;
