-- Repair: the parts of earlier migrations the live database never got
--
-- The check (check_what_is_missing.sql) found four migrations that
-- never ran, or ran only in part:
--
--   0035  enquiries          the contact page writes here, so every
--                            message sent from /contact has failed
--   0072  newsletter_signup  the media page calls this, so every
--                            newsletter signup has failed
--   0075  group_rooms,       the Hub and Pod pages read the WhatsApp
--         pod_rooms          link through these, and the same file
--                            put the access guard back on five
--                            internal views
--   0044  the scheduler      reported at the end, not changed blindly
--
-- The four lines it listed under 0001 (events.changes, .day, .hour,
-- .thanks) are not columns. They are keys inside a default value that
-- the check misread, so there is nothing to add.
--
-- Run in the Supabase SQL editor. It runs as one piece: if any line
-- fails, nothing is changed. Safe to run twice.


-- ============================================================ 0035
-- Messages from the public contact page.

do $$ begin
  create type enquiry_kind as enum ('general', 'partnership', 'press');
exception when duplicate_object then null; end $$;

do $$ begin
  create type enquiry_status as enum ('new', 'answered', 'closed');
exception when duplicate_object then null; end $$;

create table if not exists enquiries (
  id           uuid primary key default gen_random_uuid(),
  kind         enquiry_kind not null default 'general',
  full_name    text not null,
  email        citext not null,
  organisation text,
  village_id   uuid references villages(id) on delete set null,
  message      text not null,
  status       enquiry_status not null default 'new',
  answered_by  uuid references profiles(id) on delete set null,
  answered_at  timestamptz,
  created_at   timestamptz not null default now()
);

create index if not exists enquiries_status_idx on enquiries(status, created_at desc);

alter table enquiries enable row level security;

drop policy if exists enquiries_insert_anyone on enquiries;
create policy enquiries_insert_anyone on enquiries
  for insert to anon, authenticated
  with check (true);

drop policy if exists enquiries_read_global on enquiries;
create policy enquiries_read_global on enquiries
  for select to authenticated
  using (is_global_admin());

drop policy if exists enquiries_update_global on enquiries;
create policy enquiries_update_global on enquiries
  for update to authenticated
  using (is_global_admin())
  with check (is_global_admin());

grant insert on enquiries to anon, authenticated;
grant select, update on enquiries to authenticated;


-- ============================================================ 0072
-- One function owns a newsletter signup, so a stranger cannot use the
-- table to find out who is on the list.

create or replace function newsletter_signup(
  p_email  text,
  p_source text default 'media'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean citext;
begin
  clean := lower(btrim(coalesce(p_email, '')));

  if clean !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'That does not look like an email address.'
      using errcode = 'check_violation';
  end if;

  if length(clean) > 254 then
    raise exception 'That address is too long.'
      using errcode = 'check_violation';
  end if;

  insert into newsletter_signups (email, source)
  values (clean, nullif(btrim(coalesce(p_source, '')), ''))
  on conflict (email) do update
    set unsubscribed_at = null,
        source = coalesce(newsletter_signups.source, excluded.source);
end;
$$;

revoke all on function newsletter_signup(text, text) from public;
grant execute on function newsletter_signup(text, text) to anon, authenticated;

revoke insert on newsletter_signups from anon;
revoke insert on newsletter_signups from authenticated;

drop policy if exists newsletter_global_write on newsletter_signups;
create policy newsletter_global_write on newsletter_signups
  for update using (is_global_admin()) with check (is_global_admin());

grant update (unsubscribed_at, confirmed_at, source) on newsletter_signups
  to authenticated;

create index if not exists newsletter_signups_created_idx
  on newsletter_signups (created_at desc);


-- ============================================================ 0075
-- A Hub's or a Pod's WhatsApp link is an invitation to a private room.
-- Every column but the link stays readable. The list of columns is read
-- from the table itself rather than written out, so a column added
-- since 0075 is not lost.

do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'industry_groups'
     and column_name <> 'whatsapp_url';
  execute 'revoke select on industry_groups from anon, authenticated';
  execute format('grant select (%s) on industry_groups to anon, authenticated', cols);

  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'pods'
     and column_name <> 'whatsapp_url';
  execute 'revoke select on pods from anon, authenticated';
  execute format('grant select (%s) on pods to anon, authenticated', cols);
end $$;

create or replace view group_rooms as
select g.id, g.slug, g.name, g.whatsapp_url
from industry_groups g
where is_global_admin()
   or g.lead_id = auth.uid()
   or (
     is_paid()
     and exists (
       select 1 from group_members m
       where m.group_id = g.id and m.profile_id = auth.uid()
     )
   );

alter view group_rooms set (security_invoker = off);
revoke all on group_rooms from anon;
grant select on group_rooms to authenticated;

create or replace view pod_rooms as
select p.id, p.slug, p.name, p.whatsapp_url
from pods p
where is_global_admin()
   or p.lead_id = auth.uid()
   or (
     is_paid()
     and exists (
       select 1 from pod_members m
       where m.pod_id = p.id and m.profile_id = auth.uid()
     )
   );

alter view pod_rooms set (security_invoker = off);
revoke all on pod_rooms from anon;
grant select on pod_rooms to authenticated;

-- The five internal views. If 0075 never ran, these still answer any
-- signed in member: the nationality balance, who is owed recognition,
-- every course sale with guest emails, and re-enrolment progress.
-- 0075 is the last migration to define each of them, so this is the
-- same body with the guard in it.

drop view if exists circle_mix;
drop view if exists village_nationality_mix;

create view village_nationality_mix as
select
  v.id   as village_id,
  v.name as village,
  n.nationality,
  count(*)::int as members,
  (select count(*) from profiles p2
    where p2.village_id = v.id and p2.status = 'active')::int as people,
  round(
    100.0 * count(*) / nullif(
      (select count(*) from profiles p3
        where p3.village_id = v.id and p3.status = 'active'), 0
    ), 1
  ) as percent
from villages v
join profiles p on p.village_id = v.id and p.status = 'active'
cross join lateral unnest(p.nationalities) as n(nationality)
where is_global_admin() or is_local_admin(v.id)
group by v.id, v.name, n.nationality;

alter view village_nationality_mix set (security_invoker = off);
revoke all on village_nationality_mix from anon;
grant select on village_nationality_mix to authenticated;

create view circle_mix as
select
  c.id   as circle_id,
  c.village_id,
  c.name as circle_name,
  n.nationality,
  count(*)::int as members,
  (select count(*) from profiles p2
    where p2.circle_id = c.id and p2.status = 'active')::int as people,
  round(
    100.0 * count(*) / nullif(
      (select count(*) from profiles p3
        where p3.circle_id = c.id and p3.status = 'active'), 0
    ), 1
  ) as percent
from circles c
join profiles p on p.circle_id = c.id and p.status = 'active'
cross join lateral unnest(p.nationalities) as n(nationality)
where is_global_admin() or is_local_admin(c.village_id)
group by c.id, c.village_id, c.name, n.nationality;

alter view circle_mix set (security_invoker = off);
revoke all on circle_mix from anon;
grant select on circle_mix to authenticated;

drop view if exists recognition_due;
create view recognition_due as
select
  r.profile_id,
  min(case r.role
        when 'local_admin'    then 1
        when 'circle_host'    then 2
        when 'industry_lead'  then 3
        when 'pod_lead'       then 3
      end) as rank,
  (array_agg(r.role order by case r.role
        when 'local_admin'    then 1
        when 'circle_host'    then 2
        when 'industry_lead'  then 3
        when 'pod_lead'       then 3 end))[1] as role,
  (select value from settings where key = 'recognition_currency') as currency
from member_roles r
where r.ended_at is null
  and r.role in ('local_admin', 'circle_host', 'industry_lead', 'pod_lead')
  and is_global_admin()
group by r.profile_id;

alter view recognition_due set (security_invoker = off);
revoke all on recognition_due from anon;
grant select on recognition_due to authenticated;

drop view if exists course_sales;
create view course_sales as
select
  p.id           as purchase_id,
  p.course_id,
  c.title        as course_title,
  c.educator_id,
  p.profile_id   as buyer_id,
  p.guest_email,
  p.guest_name,
  p.amount_cents,
  p.currency,
  p.status,
  p.refunded_at,
  date_trunc('month', p.created_at)::date as month,
  round(p.amount_cents *
        (select value::numeric from settings where key = 'educator_share') / 100
  )::int as educator_cents,
  p.created_at
from course_purchases p
join courses c on c.id = p.course_id
where is_global_admin() or c.educator_id = auth.uid();

alter view course_sales set (security_invoker = off);
revoke all on course_sales from anon;
grant select on course_sales to authenticated;

drop view if exists founding_progress;
create view founding_progress as
  select
    village_id,
    count(*) as on_the_list,
    count(*) filter (where status = 're_enrolled') as re_enrolled,
    count(*) filter (where status in ('invited', 'reminded')) as waiting,
    count(*) filter (where status = 'declined') as declined,
    count(*) filter (where status = 'removed') as removed
  from founding_invites
  where is_global_admin() or is_local_admin(village_id)
  group by village_id;

alter view founding_progress set (security_invoker = off);
revoke all on founding_progress from anon;
grant select on founding_progress to authenticated;


-- ============================================================ 0044
-- The scheduler that sends event reminders every hour and tidies
-- recordings each night. It needs a secret only you hold, so it is not
-- installed from here. One fault is fixed if it is there: the call was
-- written as extensions.net.http_get, which Postgres refuses, so every
-- run failed. pg_net's function is net.http_get.

do $$
begin
  if to_regprocedure('private.call_job(text)') is not null then
    execute $f$
      create or replace function private.call_job(path text)
      returns void
      language plpgsql
      security definer
      set search_path = private, extensions, public
      as $body$
      declare
        base   text;
        secret text;
      begin
        select value into base   from private.config where key = 'site_url';
        select value into secret from private.config where key = 'cron_secret';
        if base is null then
          raise notice 'No site_url in private.config, so nothing was called.';
          return;
        end if;
        perform net.http_get(
          url := base || path,
          headers := jsonb_build_object(
            'Authorization', 'Bearer ' || coalesce(secret, ''),
            'Content-Type', 'application/json'
          ),
          timeout_milliseconds := 55000
        );
      end;
      $body$
    $f$;
  end if;
end $$;


-- ====================================================== what it found
-- One row per piece. The first four should say yes. The last three say
-- whether the scheduler is set up at all.

drop table if exists repair_report;
create temp table repair_report (n int, piece text, present text);

do $$
declare
  cfg int;
  jobs int;
begin
  insert into repair_report values
    (1, 'enquiries table',
        case when to_regclass('public.enquiries') is not null then 'yes' else 'NO' end),
    (2, 'newsletter_signup function',
        case when to_regprocedure('public.newsletter_signup(text,text)') is not null then 'yes' else 'NO' end),
    (3, 'group_rooms view',
        case when to_regclass('public.group_rooms') is not null then 'yes' else 'NO' end),
    (4, 'pod_rooms view',
        case when to_regclass('public.pod_rooms') is not null then 'yes' else 'NO' end),
    (5, 'scheduler: call_job function',
        case when to_regprocedure('private.call_job(text)') is not null then 'yes' else 'not installed' end);

  if to_regclass('private.config') is null then
    insert into repair_report values (6, 'scheduler: site_url and secret set', 'not installed');
  else
    execute 'select count(*) from private.config where key in (''site_url'', ''cron_secret'')' into cfg;
    insert into repair_report values (6, 'scheduler: site_url and secret set',
      case when cfg = 2 then 'yes' else 'missing' end);
  end if;

  if to_regclass('cron.job') is null then
    insert into repair_report values (7, 'scheduler: jobs scheduled', 'pg_cron not on');
  else
    execute 'select count(*) from cron.job where jobname like ''expatpreneurs-%''' into jobs;
    insert into repair_report values (7, 'scheduler: jobs scheduled', jobs || ' of 2');
  end if;
end $$;

select piece, present from repair_report order by n;
