-- Whether learners may download a course's files
--
-- An educator decides, per course, whether the files on its lessons can
-- be downloaded. Off by default, which protects what they made: a PDF is
-- then read inside the lesson only, and other stored files are not
-- handed out. They can change it at any time.
--
-- Run in the Supabase SQL editor. Safe to run twice.

alter table courses add column if not exists allow_downloads boolean not null default false;

comment on column courses.allow_downloads is
  'True lets learners download lesson files. False shows PDFs in the '
  'lesson to read only, and keeps every other stored file back.';

grant select (allow_downloads) on courses to anon, authenticated;

select count(*) as courses, count(*) filter (where allow_downloads) as allowing_downloads
  from courses;
