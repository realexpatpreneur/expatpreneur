-- The course system
--
-- A course was a flat list of lessons, each a title, some plain text and
-- one video link. This gives it what a proper course needs:
--
--   modules        lessons are grouped into sections, in an order the
--                  educator sets and can rearrange
--   lessons        a draft or live state, a free preview, minutes, files
--                  to download, and a kind: a lesson or a quiz
--   quizzes        questions whose answers learners never see until they
--                  answer; a pass marks the quiz done
--   certificates   issued when every lesson is done, each with a code
--                  anybody can check
--   reviews        a rating and a few words from people who took it
--   live sessions  a live course can have several dated sessions and a
--                  seat limit; the joining link only reaches learners
--   insight        how far learners get, lesson by lesson
--   files          a private store for lesson downloads
--
-- Run in the Supabase SQL editor. Safe to run twice.


-- ===================================================== who may see it
-- A course is open to look at (its outline, sessions and reviews) when
-- it is published and approved and the reader is a member, or it is
-- listed publicly. Its educator and the Global team always see it.

create or replace function course_is_visible(p_course uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from courses c
     where c.id = p_course
       and (
         c.educator_id = auth.uid()
         or is_global_admin()
         or (
           c.status = 'published' and c.review = 'approved'
           and (is_member() or c.public_listing)
         )
       )
  )
$$;

-- Whether the caller may take the course: what lessons_read already
-- asks, as one function the quiz and certificate functions can call.
create or replace function course_is_open_to_me(p_course uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from courses c
     where c.id = p_course
       and (
         c.educator_id = auth.uid()
         or is_global_admin()
         or (
           c.status = 'published' and c.review = 'approved'
           and is_member()
           and (c.tier = 'all' or is_paid())
           and (coalesce(c.member_price_cents, c.price_cents) = 0 or has_paid_for(c.id))
         )
       )
  )
$$;

create or replace function teaches_course(p_course uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from courses c
     where c.id = p_course and (c.educator_id = auth.uid() or is_global_admin())
  )
$$;

grant execute on function course_is_visible(uuid) to anon, authenticated;
grant execute on function course_is_open_to_me(uuid) to authenticated;
grant execute on function teaches_course(uuid) to authenticated;


-- ============================================================ modules

create table if not exists course_modules (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references courses(id) on delete cascade,
  position    int not null default 1,
  title       text not null,
  summary     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists course_modules_course_idx on course_modules(course_id, position);

drop trigger if exists course_modules_updated on course_modules;
create trigger course_modules_updated before update on course_modules
  for each row execute function set_updated_at();

alter table course_modules enable row level security;

drop policy if exists course_modules_read on course_modules;
create policy course_modules_read on course_modules
  for select using (course_is_visible(course_id));

drop policy if exists course_modules_write on course_modules;
create policy course_modules_write on course_modules
  for all using (teaches_course(course_id)) with check (teaches_course(course_id));

grant select on course_modules to anon, authenticated;
grant insert, update, delete on course_modules to authenticated;


-- ============================================================ lessons

-- Positions are now kept within a module and rearranged freely, so two
-- lessons may briefly share a number while they move.
alter table lessons drop constraint if exists lessons_course_id_position_key;

alter table lessons add column if not exists module_id uuid references course_modules(id) on delete set null;
alter table lessons add column if not exists kind text not null default 'lesson';
alter table lessons add column if not exists minutes int;
alter table lessons add column if not exists is_preview boolean not null default false;
alter table lessons add column if not exists status text not null default 'live';
alter table lessons add column if not exists attachments jsonb not null default '[]'::jsonb;
alter table lessons add column if not exists pass_percent int not null default 70;

alter table lessons drop constraint if exists lessons_kind_check;
alter table lessons add constraint lessons_kind_check check (kind in ('lesson', 'quiz'));
alter table lessons drop constraint if exists lessons_status_check;
alter table lessons add constraint lessons_status_check check (status in ('draft', 'live'));
alter table lessons drop constraint if exists lessons_pass_percent_check;
alter table lessons add constraint lessons_pass_percent_check check (pass_percent between 0 and 100);

create index if not exists lessons_module_idx on lessons(module_id, position);

-- Learners read live lessons of a course open to them. Anybody who may
-- look at the course reads a lesson marked as a free preview. Drafts are
-- the educator's alone.
drop policy if exists lessons_read on lessons;
create policy lessons_read on lessons
  for select using (
    teaches_course(course_id)
    or (
      status = 'live'
      and (
        course_is_open_to_me(course_id)
        or (is_preview and course_is_visible(course_id))
      )
    )
  );

grant select on lessons to anon;

-- Every course that already has lessons gets one module holding them, so
-- nothing is left outside the new outline. Filing a lesson into its
-- module is not a change to what it teaches, so the rule that sends an
-- edited course back for review is paused while it happens.
do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'lessons_reopen_review') then
    alter table lessons disable trigger lessons_reopen_review;
  end if;
end $$;

insert into course_modules (course_id, position, title)
select distinct l.course_id, 1, 'Course content'
  from lessons l
 where l.module_id is null
   and not exists (select 1 from course_modules m where m.course_id = l.course_id);

update lessons l
   set module_id = (select m.id from course_modules m
                     where m.course_id = l.course_id
                     order by m.position limit 1)
 where l.module_id is null;

do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'lessons_reopen_review') then
    alter table lessons enable trigger lessons_reopen_review;
  end if;
end $$;

-- Progress counts only lessons learners can see.
create or replace view course_progress as
select e.course_id,
       e.profile_id,
       (select count(*) from lessons l
         where l.course_id = e.course_id and l.status = 'live')::int as lessons,
       (select count(*) from lesson_progress p
          join lessons l on l.id = p.lesson_id
         where l.course_id = e.course_id and l.status = 'live'
           and p.profile_id = e.profile_id)::int as done
from enrolments e;

-- The outline: titles and shape of every live lesson, for anybody who
-- may look at the course, including people who have not started it.
create or replace function course_outline(p_course uuid)
returns table (
  id uuid, module_id uuid, pos int, title text, kind text,
  minutes int, is_preview boolean, has_video boolean, status text
)
language sql stable security definer set search_path = public as $$
  select l.id, l.module_id, l.position, l.title, l.kind, l.minutes,
         l.is_preview, (l.video_url is not null and l.video_url <> ''), l.status
    from lessons l
   where l.course_id = p_course
     and course_is_visible(p_course)
     and (l.status = 'live' or teaches_course(p_course))
   order by l.position
$$;
grant execute on function course_outline(uuid) to anon, authenticated;


-- ======================================================= enrolments

alter table enrolments add column if not exists last_lesson_id uuid references lessons(id) on delete set null;
grant update (last_lesson_id) on enrolments to authenticated;


-- ============================================================ quizzes

create table if not exists quiz_questions (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references lessons(id) on delete cascade,
  position    int not null default 1,
  prompt      text not null,
  options     text[] not null,
  answer      int not null,
  explain     text,
  created_at  timestamptz not null default now(),
  constraint quiz_questions_options check (array_length(options, 1) between 2 and 6),
  constraint quiz_questions_answer check (answer >= 0 and answer < array_length(options, 1))
);
create index if not exists quiz_questions_lesson_idx on quiz_questions(lesson_id, position);

alter table quiz_questions enable row level security;

drop policy if exists quiz_questions_read on quiz_questions;
create policy quiz_questions_read on quiz_questions
  for select using (exists (select 1 from lessons l where l.id = lesson_id));

drop policy if exists quiz_questions_write on quiz_questions;
create policy quiz_questions_write on quiz_questions
  for all using (
    exists (select 1 from lessons l where l.id = lesson_id and teaches_course(l.course_id))
  )
  with check (
    exists (select 1 from lessons l where l.id = lesson_id and teaches_course(l.course_id))
  );

-- A learner reads the question and the choices, never the answer or the
-- explanation. Those come back only from submit_quiz, after answering.
revoke all on quiz_questions from anon, authenticated;
grant select (id, lesson_id, position, prompt, options) on quiz_questions to authenticated;
grant insert (lesson_id, position, prompt, options, answer, explain) on quiz_questions to authenticated;
grant update (position, prompt, options, answer, explain) on quiz_questions to authenticated;
grant delete on quiz_questions to authenticated;

-- The educator's own view of a quiz, answers included.
create or replace function quiz_for_editing(p_lesson uuid)
returns table (id uuid, pos int, prompt text, options text[], answer int, explain text)
language sql stable security definer set search_path = public as $$
  select q.id, q.position, q.prompt, q.options, q.answer, q.explain
    from quiz_questions q
    join lessons l on l.id = q.lesson_id
   where q.lesson_id = p_lesson and teaches_course(l.course_id)
   order by q.position
$$;
grant execute on function quiz_for_editing(uuid) to authenticated;

create table if not exists quiz_attempts (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references lessons(id) on delete cascade,
  profile_id  uuid not null references profiles(id) on delete cascade,
  answers     int[] not null,
  score       int not null,
  total       int not null,
  passed      boolean not null,
  created_at  timestamptz not null default now()
);
create index if not exists quiz_attempts_lesson_idx on quiz_attempts(lesson_id, profile_id);

alter table quiz_attempts enable row level security;

drop policy if exists quiz_attempts_read on quiz_attempts;
create policy quiz_attempts_read on quiz_attempts
  for select using (
    profile_id = auth.uid()
    or exists (select 1 from lessons l where l.id = lesson_id and teaches_course(l.course_id))
  );

revoke insert, update, delete on quiz_attempts from anon, authenticated;
grant select on quiz_attempts to authenticated;

-- Marks a quiz. Records the attempt, and a pass counts the quiz as done.
create or replace function submit_quiz(p_lesson uuid, p_answers int[])
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  the_course uuid;
  the_pass   int;
  q          record;
  got        int := 0;
  n          int := 0;
  results    jsonb := '[]'::jsonb;
  chosen     int;
  passed     boolean;
begin
  select l.course_id, l.pass_percent into the_course, the_pass
    from lessons l
   where l.id = p_lesson and l.kind = 'quiz' and l.status = 'live';
  if the_course is null then
    raise exception 'That quiz is not open.' using errcode = 'check_violation';
  end if;

  if not (
    teaches_course(the_course)
    or (course_is_open_to_me(the_course)
        and exists (select 1 from enrolments e
                     where e.course_id = the_course and e.profile_id = auth.uid()))
  ) then
    raise exception 'Start the course to take its quizzes.' using errcode = 'insufficient_privilege';
  end if;

  for q in
    select * from quiz_questions where lesson_id = p_lesson order by position, created_at
  loop
    n := n + 1;
    chosen := coalesce(p_answers[n], -1);
    if chosen = q.answer then got := got + 1; end if;
    results := results || jsonb_build_object(
      'correct', chosen = q.answer,
      'answer', q.answer,
      'explain', q.explain
    );
  end loop;

  if n = 0 then
    raise exception 'This quiz has no questions yet.' using errcode = 'check_violation';
  end if;

  passed := (got * 100) >= (the_pass * n);

  insert into quiz_attempts (lesson_id, profile_id, answers, score, total, passed)
  values (p_lesson, auth.uid(), p_answers, got, n, passed);

  if passed then
    insert into lesson_progress (lesson_id, profile_id)
    values (p_lesson, auth.uid())
    on conflict do nothing;
  end if;

  return jsonb_build_object('score', got, 'total', n, 'passed', passed,
                            'pass_percent', the_pass, 'results', results);
end $$;
grant execute on function submit_quiz(uuid, int[]) to authenticated;


-- ======================================================= certificates

create table if not exists course_certificates (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references courses(id) on delete cascade,
  profile_id  uuid not null references profiles(id) on delete cascade,
  code        text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 10)),
  issued_at   timestamptz not null default now(),
  unique (course_id, profile_id)
);

alter table course_certificates enable row level security;

drop policy if exists course_certificates_read on course_certificates;
create policy course_certificates_read on course_certificates
  for select using (profile_id = auth.uid() or teaches_course(course_id));

revoke insert, update, delete on course_certificates from anon, authenticated;
grant select on course_certificates to authenticated;

-- Issues the certificate once every live lesson is done, and marks the
-- course finished. Returns its code, or null while lessons remain.
create or replace function claim_certificate(p_course uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare
  total int;
  done  int;
  the_code text;
begin
  if not exists (select 1 from enrolments
                  where course_id = p_course and profile_id = auth.uid()) then
    return null;
  end if;

  select count(*) into total from lessons
   where course_id = p_course and status = 'live';
  select count(*) into done from lesson_progress p
    join lessons l on l.id = p.lesson_id
   where l.course_id = p_course and l.status = 'live' and p.profile_id = auth.uid();

  if total = 0 or done < total then
    return null;
  end if;

  insert into course_certificates (course_id, profile_id)
  values (p_course, auth.uid())
  on conflict (course_id, profile_id) do nothing;

  update enrolments set completed_at = coalesce(completed_at, now())
   where course_id = p_course and profile_id = auth.uid();

  select code into the_code from course_certificates
   where course_id = p_course and profile_id = auth.uid();
  return the_code;
end $$;
grant execute on function claim_certificate(uuid) to authenticated;

-- What a certificate says, for anybody holding its code.
create or replace function certificate_lookup(p_code text)
returns table (learner text, course text, slug text, educator text, issued_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.full_name, c.title, c.slug, e.full_name, cc.issued_at
    from course_certificates cc
    join courses c on c.id = cc.course_id
    join profiles p on p.id = cc.profile_id
    left join profiles e on e.id = c.educator_id
   where cc.code = upper(btrim(p_code))
$$;
grant execute on function certificate_lookup(text) to anon, authenticated;


-- ============================================================ reviews

create table if not exists course_reviews (
  course_id   uuid not null references courses(id) on delete cascade,
  profile_id  uuid not null references profiles(id) on delete cascade,
  rating      int not null check (rating between 1 and 5),
  body        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (course_id, profile_id)
);

drop trigger if exists course_reviews_updated on course_reviews;
create trigger course_reviews_updated before update on course_reviews
  for each row execute function set_updated_at();

alter table course_reviews enable row level security;

drop policy if exists course_reviews_read on course_reviews;
create policy course_reviews_read on course_reviews
  for select using (course_is_visible(course_id) or profile_id = auth.uid());

-- Only somebody who started the course reviews it, under their own name.
drop policy if exists course_reviews_write on course_reviews;
create policy course_reviews_write on course_reviews
  for insert with check (
    profile_id = auth.uid()
    and exists (select 1 from enrolments e where e.course_id = course_reviews.course_id and e.profile_id = auth.uid())
  );

drop policy if exists course_reviews_change on course_reviews;
create policy course_reviews_change on course_reviews
  for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

drop policy if exists course_reviews_remove on course_reviews;
create policy course_reviews_remove on course_reviews
  for delete using (profile_id = auth.uid() or is_global_admin());

grant select on course_reviews to anon, authenticated;
grant insert, update, delete on course_reviews to authenticated;

-- Reviews with the reviewer's first name, for the course page, including
-- for visitors who cannot read member profiles.
create or replace function course_review_list(p_course uuid)
returns table (rating int, body text, created_at timestamptz, name text, mine boolean)
language sql stable security definer set search_path = public as $$
  select r.rating, r.body, r.created_at,
         split_part(coalesce(p.full_name, 'A member'), ' ', 1),
         r.profile_id = auth.uid()
    from course_reviews r
    join profiles p on p.id = r.profile_id
   where r.course_id = p_course and course_is_visible(p_course)
   order by r.created_at desc
   limit 50
$$;
grant execute on function course_review_list(uuid) to anon, authenticated;

create or replace view course_ratings as
select course_id,
       round(avg(rating)::numeric, 1) as average,
       count(*)::int as reviews
  from course_reviews
 where course_is_visible(course_id)
 group by course_id;
alter view course_ratings set (security_invoker = off);
grant select on course_ratings to anon, authenticated;


-- ======================================================= live sessions

alter table courses add column if not exists capacity int;
alter table courses drop constraint if exists courses_capacity_check;
alter table courses add constraint courses_capacity_check check (capacity is null or capacity > 0);

create table if not exists course_sessions (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references courses(id) on delete cascade,
  position    int not null default 1,
  title       text not null,
  starts_at   timestamptz not null,
  ends_at     timestamptz,
  join_url    text,
  created_at  timestamptz not null default now()
);
create index if not exists course_sessions_course_idx on course_sessions(course_id, starts_at);

alter table course_sessions enable row level security;

drop policy if exists course_sessions_read on course_sessions;
create policy course_sessions_read on course_sessions
  for select using (course_is_visible(course_id));

drop policy if exists course_sessions_write on course_sessions;
create policy course_sessions_write on course_sessions
  for all using (teaches_course(course_id)) with check (teaches_course(course_id));

-- The joining link is not readable from the table. Learners who started
-- the course, and its educator, get it from course_session_links.
revoke all on course_sessions from anon, authenticated;
grant select (id, course_id, position, title, starts_at, ends_at, created_at) on course_sessions to anon, authenticated;
grant insert (course_id, position, title, starts_at, ends_at, join_url) on course_sessions to authenticated;
grant update (position, title, starts_at, ends_at, join_url) on course_sessions to authenticated;
grant delete on course_sessions to authenticated;

create or replace function course_session_links(p_course uuid)
returns table (id uuid, join_url text)
language sql stable security definer set search_path = public as $$
  select s.id, s.join_url
    from course_sessions s
   where s.course_id = p_course
     and (
       teaches_course(p_course)
       or (course_is_open_to_me(p_course)
           and exists (select 1 from enrolments e
                        where e.course_id = p_course and e.profile_id = auth.uid()))
     )
$$;
grant execute on function course_session_links(uuid) to authenticated;

-- A full course takes nobody else.
create or replace function enrolment_respects_capacity()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cap int;
  taken int;
begin
  select capacity into cap from courses where id = new.course_id;
  if cap is not null then
    select count(*) into taken from enrolments where course_id = new.course_id;
    if taken >= cap then
      raise exception 'This course is full.' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists enrolments_capacity on enrolments;
create trigger enrolments_capacity before insert on enrolments
  for each row execute function enrolment_respects_capacity();


-- ============================================================ insight

-- How many learners finished each lesson, for the course's educator.
create or replace view lesson_completion as
select l.id as lesson_id, l.course_id, count(p.profile_id)::int as done
  from lessons l
  left join lesson_progress p on p.lesson_id = l.id
 where teaches_course(l.course_id)
 group by l.id, l.course_id;
alter view lesson_completion set (security_invoker = off);
revoke all on lesson_completion from anon;
grant select on lesson_completion to authenticated;

create or replace view quiz_results as
select a.lesson_id, l.course_id,
       count(*)::int as attempts,
       count(distinct a.profile_id)::int as people,
       round(avg(a.score::numeric * 100 / nullif(a.total, 0)), 0)::int as average_percent,
       count(*) filter (where a.passed)::int as passes
  from quiz_attempts a
  join lessons l on l.id = a.lesson_id
 where teaches_course(l.course_id)
 group by a.lesson_id, l.course_id;
alter view quiz_results set (security_invoker = off);
revoke all on quiz_results from anon;
grant select on quiz_results to authenticated;


-- ======================================================= what visitors see

grant select (cover_url, description, capacity, educator_id) on courses to anon;
grant select (capacity) on courses to authenticated;


-- ========================================================== lesson files
-- Downloads are private. An educator uploads into their own folder; the
-- lesson page hands each learner a link that lasts an hour.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('course-files', 'course-files', false, 52428800, array[
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
  'text/csv',
  'text/plain',
  'image/png',
  'image/jpeg',
  'audio/mpeg'
])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "educators upload course files" on storage.objects;
create policy "educators upload course files" on storage.objects
  for insert with check (
    bucket_id = 'course-files'
    and (is_educator() or is_global_admin())
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "educators read their course files" on storage.objects;
create policy "educators read their course files" on storage.objects
  for select using (
    bucket_id = 'course-files'
    and ((storage.foldername(name))[1] = auth.uid()::text or is_global_admin())
  );

drop policy if exists "educators remove their course files" on storage.objects;
create policy "educators remove their course files" on storage.objects
  for delete using (
    bucket_id = 'course-files'
    and ((storage.foldername(name))[1] = auth.uid()::text or is_global_admin())
  );


-- ============================================================== check

select 'modules' as piece, (to_regclass('public.course_modules') is not null) as ready
union all select 'quizzes', to_regclass('public.quiz_questions') is not null
union all select 'certificates', to_regclass('public.course_certificates') is not null
union all select 'reviews', to_regclass('public.course_reviews') is not null
union all select 'live sessions', to_regclass('public.course_sessions') is not null
union all select 'lessons in modules',
  not exists (select 1 from lessons where module_id is null);
