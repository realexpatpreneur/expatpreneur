-- Read only. Whether 0090 (members suggest resources) is in place.
-- Every row should say yes.

select 'status column on resources' as piece,
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'resources' and column_name = 'status'
       ) then 'yes' else 'NO, run 0090' end as present
union all
select 'members may suggest (resources_suggest)',
       case when exists (
         select 1 from pg_policies
         where schemaname = 'public' and tablename = 'resources' and policyname = 'resources_suggest'
       ) then 'yes' else 'NO, run 0090' end
union all
select 'members read only what is live (resources_read)',
       case when exists (
         select 1 from pg_policies
         where schemaname = 'public' and tablename = 'resources' and policyname = 'resources_read'
           and qual like '%status%'
       ) then 'yes' else 'NO, run 0090' end;
