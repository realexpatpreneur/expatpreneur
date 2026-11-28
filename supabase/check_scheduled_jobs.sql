-- Read only. Whether the three scheduled jobs are running, and whether
-- the reminder and tidy calls reach the website.
--
-- Run after the top of the next hour, so the reminders job has had a
-- run since 0091 fixed its call.

-- 1. The last run of each job, and how it ended.
select j.jobname,
       j.schedule,
       d.status,
       d.start_time,
       left(d.return_message, 200) as message
from cron.job j
left join lateral (
  select status, start_time, return_message
  from cron.job_run_details r
  where r.jobid = j.jobid
  order by start_time desc
  limit 1
) d on true
where j.jobname like 'expatpreneurs-%'
order by j.jobname;

-- 2. What the website answered to the most recent calls. 200 means the
-- job ran; 401 means the secret in the database does not match
-- CRON_SECRET in Vercel.
select created,
       status_code,
       left(coalesce(error_msg, content::text), 200) as answer
from net._http_response
order by created desc
limit 5;
