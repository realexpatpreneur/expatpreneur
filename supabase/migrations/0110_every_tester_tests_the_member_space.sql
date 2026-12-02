-- ExpatPreneurs Global: every tester tests the public site and the
-- member space.
--
-- Everybody on the platform arrives as a visitor and is a member first,
-- whatever else they run, so the Visitor and Member tasks now reach every
-- tester. What 0109 set out stays otherwise the same:
--
--   Global Admin              every level
--   Local Admin               Visitor, Member, Local Admin and Educator
--   Educator                  Visitor, Member and Educator
--   Pod Lead, Industry Lead   Visitor, Member and Pods and Groups
--   anybody else              Visitor and Member
--
-- Run after 0109_testers_see_their_spaces.sql. Safe to run more than once,
-- including over an earlier version of this file.

create or replace function tester_levels() returns text[]
language sql stable security definer set search_path = public as $$
  select case
    when is_global_admin()
      then array['Visitor', 'Member', 'Local Admin', 'Educator', 'Pods and Groups', 'Global Admin']
    else array['Visitor', 'Member'] || array(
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
    )
  end
$$;

grant execute on function tester_levels() to authenticated;
