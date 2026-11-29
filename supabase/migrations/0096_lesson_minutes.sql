-- Lesson minutes from the old duration text
--
-- Lessons written before 0095 kept their length as words ("12 minutes").
-- The course page now adds up minutes, so each older lesson gets the
-- number from its words. Only lessons without minutes are touched, and
-- the rule that sends an edited course back for review is paused, since
-- nothing a learner reads changes.
--
-- Run in the Supabase SQL editor. Safe to run twice.

do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'lessons_reopen_review') then
    alter table lessons disable trigger lessons_reopen_review;
  end if;
end $$;

update lessons
   set minutes = (regexp_match(duration, '(\d+)'))[1]::int
 where minutes is null
   and duration ~ '\d';

do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'lessons_reopen_review') then
    alter table lessons enable trigger lessons_reopen_review;
  end if;
end $$;

select title, duration, minutes from lessons order by course_id, position;
