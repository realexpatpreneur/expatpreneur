-- Payments set aside

-- Membership is free for now. Kristiane's instruction, November 2026:
-- payment is set aside, not discarded, and will be looked at again later.
-- The curated part stays exactly as it is. People still request an
-- invitation, and a Local Admin still decides.

-- So this is a switch, not a removal. One row in settings says whether
-- payment is asked for. While it is off, everybody who is part of the
-- network counts as paid, so every policy that asks is_paid(), and
-- every lapse clock that asks is_paid_row(), opens without anybody's plan
-- being touched. Stripe, the plans, the prices and the founding seats all
-- stay where they are. Putting the row back to 'on' puts every rule back
-- the way 0067 and 0083 wrote it.

-- What being part of the network means does not change: onboarding,
-- active or quiet. Invited, left and removed stay out. An invited person
-- becomes active when they finish their profile, which the app does.

-- ------------------------------------------------------------ the switch

insert into settings (key, value, note)
values (
  'payments',
  'off',
  'on asks members to pay for Village Membership; off makes membership free for everybody who is part of the network'
)
on conflict (key) do update set value = 'off', note = excluded.note;

create or replace function payments_on() returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select value from settings where key = 'payments'),
    'on'
  ) = 'on'
$$;

comment on function payments_on() is
  'Whether Village Membership is paid for. A missing row means on, so a '
  'database without this migration behaves exactly as before.';

grant execute on function payments_on() to anon, authenticated;

-- Anybody may read the switch. It says nothing private, and the public
-- pages need it to know whether to show prices.
drop policy if exists settings_read on settings;
create policy settings_read on settings
  for select using (
    is_any_admin()
    or key in ('default_language', 'languages_prepared', 'educator_share', 'payments')
  );

-- ------------------------------------------------- the two paid checks

create or replace function is_paid() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and status in ('onboarding', 'active', 'quiet')
      and (
        not payments_on()
        or plan = 'paid'
        or complimentary
        or has_complimentary_role()
      )
  )
$$;

create or replace function is_paid_row(
  p_id uuid, p_plan plan_tier, p_complimentary boolean, p_status member_status
) returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_status in ('onboarding', 'active', 'quiet')
     and (
       not payments_on()
       or p_plan = 'paid'
       or coalesce(p_complimentary, false)
       or exists (
         select 1 from member_roles
         where profile_id = p_id
           and ended_at is null
           and role in ('global_admin', 'local_admin', 'pod_lead', 'industry_lead')
       )
     );
$$;

comment on function is_paid_row(uuid, plan_tier, boolean, member_status) is
  'is_paid() for a given row rather than for the caller. While payments '
  'are off (0086) everybody in place counts. The four roles are the same '
  'four has_complimentary_role() lists in 0067 and '
  'ROLES_THAT_CARRY_MEMBERSHIP lists in lib/member.ts.';

-- ------------------------------------------- stop the clocks that ran

-- 0083 stamps a date when somebody stops counting as paid, and frees
-- their Circle seat thirty five days later. Nobody stops counting while
-- payments are off, so touch every row in place once: the trigger re-
-- decides each one and clears any clock that had started.
update profiles
   set status = status
 where status in ('onboarding', 'active', 'quiet');
