-- A full sample course, and live sessions for the sample workshop
--
-- "Entering a new market: a founder's playbook" shows everything the
-- course system does:
--
--   4 modules, 10 lessons, 2 quizzes
--   videos that play inside the lesson, from YouTube and from Vimeo
--   written lessons with headings, lists and links
--   free preview lessons, open before anybody starts
--   PDFs to read in the lesson (added after this file runs, through
--   the lesson editor, so they sit in private storage)
--   downloads switched on, so its files can be downloaded; the Dubai
--   sample has them off, to show the other way
--   a certificate at the end
--
-- The videos are public talks by their own authors, played from YouTube
-- and Vimeo; nothing is copied:
--   How To Talk To Users, Y Combinator Startup School (YouTube)
--   Validating Customer Demand with Prototypes, Steve Cohn (Vimeo)
--   Kevin Hale, Startup Pricing 101, Y Combinator (YouTube)
--   Per Sjofors on Data-Driven Pricing Strategy (Vimeo)
--
-- It also gives the live workshop "Pricing your services across markets"
-- three dated sessions and a seat limit of 30.
--
-- Everything belongs to Godwin Mayaki's account and its slug starts with
-- "sample-". Run in the Supabase SQL editor. Running it again replaces
-- the sample course with a fresh copy.

create or replace function toggle_sample_triggers(turn_on boolean)
returns void language plpgsql as $$
declare
  t record;
begin
  for t in
    select c.relname as tab, g.tgname as trig
      from pg_trigger g join pg_class c on c.oid = g.tgrelid
     where g.tgname in ('courses_review_on_insert', 'courses_review_guard', 'lessons_reopen_review')
  loop
    execute format('alter table %I %s trigger %I', t.tab, case when turn_on then 'enable' else 'disable' end, t.trig);
  end loop;
end $$;

do $$
declare
  me      uuid;
  c       uuid;
  m1      uuid;
  m2      uuid;
  m3      uuid;
  m4      uuid;
  q1      uuid;
  q2      uuid;
  live    uuid;
begin
  select id into me from profiles where lower(email) = 'realexpatpreneur@gmail.com' limit 1;
  if me is null then
    raise exception 'The account realexpatpreneur@gmail.com was not found.';
  end if;

  perform toggle_sample_triggers(false);

  -- A fresh copy each time.
  delete from courses where slug = 'sample-new-market-playbook';

  insert into courses (
    slug, title, summary, description, educator_id, level, duration, tier,
    status, review, reviewed_at, cover_url, price_cents, currency,
    public_listing, format, outcomes, allow_downloads
  ) values (
    'sample-new-market-playbook',
    'Entering a new market: a founder''s playbook',
    'From the first customer conversation to your first ninety days, for founders taking a business into a new country.',
    $d$Most founders who move abroad bring a business that worked somewhere else. This course is about the part in between: finding out whether the new market wants it, pricing it for people who pay differently, and getting through the first ninety days without burning the savings.

## Who it is for

- Founders who have just arrived in a new city, or are about to
- Anyone selling into a second country for the first time
- Freelancers turning a service into a business abroad

## How it works

Ten short lessons in four modules. Some are videos from people who have taught this well for years, played right here in the lesson. Some are written, with worksheets to read or download. Two short quizzes check what stuck. Finish every lesson and you get a certificate you can share.

Take it in your own time. Your progress is kept, and the course picks up where you stopped.$d$,
    me, 'starting out', 'About 2 hours, in ten lessons', 'all',
    'published', 'approved', now(), '/brand/cafe.jpg', 0, 'EUR',
    true, 'recorded',
    array[
      'Run customer conversations that tell you the truth',
      'Test demand in a new market before spending on it',
      'Set prices that fit the market you are entering',
      'Plan your first ninety days, week by week'
    ],
    true
  ) returning id into c;

  insert into course_modules (course_id, position, title, summary) values
    (c, 1, 'Before you build anything', 'What the new market wants, from the people in it') returning id into m1;
  insert into course_modules (course_id, position, title, summary) values
    (c, 2, 'Testing demand', 'Cheap ways to find out whether anybody will pay') returning id into m2;
  insert into course_modules (course_id, position, title, summary) values
    (c, 3, 'Pricing across borders', 'One business, different markets, different prices') returning id into m3;
  insert into course_modules (course_id, position, title, summary) values
    (c, 4, 'Your first ninety days', 'Turning what you learned into a plan') returning id into m4;

  -- ------------------------------------------------------- module one
  insert into lessons (course_id, module_id, position, title, kind, status, is_preview, minutes, duration, body) values
  (c, m1, 1, 'Welcome, and how this course works', 'lesson', 'live', true, 4, '4 minutes',
$b$Welcome. This course is short on purpose. Each lesson does one job, and you can take them in an evening or over a few weeks.

## What you will find in it

- **Videos** that play right here. Some are talks by people who teach this for a living, on YouTube and Vimeo.
- **Written lessons**, like this one, with the points that matter pulled out.
- **Worksheets** as PDFs. Read them in the lesson, or download them to fill in.
- **Two quizzes.** Pass each to count it done. You can take them as often as you like.
- **A certificate** when every lesson is done.

## How to get the most from it

1. Take the lessons in order. Each one builds on the last.
2. Do the worksheet before moving on. It takes ten minutes and it is where the learning sticks.
3. Bring a real question from your own business. Ask it in your Village; somebody there has usually been through it.

When you are ready, press **Complete and continue** below.$b$),
  (c, m1, 2, 'Talk to customers before you build', 'lesson', 'live', true, 20, '20 minutes',
$b$Before anything else, talk to the people you want to sell to in the new market. Not to pitch, but to learn how they handle the problem today, what it costs them, and what they have already tried.

This talk from Y Combinator's Startup School is one of the clearest on how to do it.

## Points to take away

- Ask about what people **did**, not what they would do. Past behaviour is evidence; opinions about the future are not.
- Keep the conversation on **their problem**, not your idea.
- Listen for what they already pay for, in money or in time.
- Talk to at least ten people before you decide anything.

## In a new country

Conversations go differently across cultures. In some markets people are too polite to say no. Ask for something small at the end, like an introduction or a second meeting, and see whether they follow through. That tells you more than any answer.

*Video: How To Talk To Users, Y Combinator Startup School, on YouTube.*$b$),
  (c, m1, 3, 'Quiz: customer conversations', 'quiz', 'live', false, 3, '3 minutes',
$b$Three questions on the last lesson. You need two right to pass.$b$);

  update lessons set video_url = 'https://www.youtube.com/watch?v=z1iF1c8w5Lg'
   where course_id = c and title = 'Talk to customers before you build';

  -- ------------------------------------------------------- module two
  insert into lessons (course_id, module_id, position, title, kind, status, is_preview, minutes, duration, video_url, body) values
  (c, m2, 1, 'Validating demand with prototypes', 'lesson', 'live', false, 19, '19 minutes', 'https://vimeo.com/137683979',
$b$Once you know the problem, test whether people will act on a solution before you build it properly. A landing page, a mock up, a manual version of the service: anything that asks somebody to commit.

## What to test

- **Will they notice it?** Do the right people stop and look?
- **Will they act?** Sign up, book a call, put down a deposit.
- **Will they pay?** The strongest test, and the one most founders skip.

## Use the interview guide

The guide in this lesson has the questions to ask after somebody tries your prototype. Read it here, or download it to print.

*Video: Validating Customer Demand with Prototypes, Steve Cohn, on Vimeo.*$b$),
  (c, m2, 2, 'The market entry checklist', 'lesson', 'live', false, 15, '15 minutes', null,
$b$Before you spend on an office, a licence or a launch, go through this checklist. It is two pages, and it is the one members in the Villages say they wish they had had.

## How to use it

1. Read it through once, in the lesson.
2. Mark each line: done, not needed, or still to find out.
3. Anything still to find out becomes a question for your Village.

The checklist is shown below. Downloads are on for this course, so you can keep a copy.$b$);

  -- ----------------------------------------------------- module three
  insert into lessons (course_id, module_id, position, title, kind, status, is_preview, minutes, duration, video_url, body) values
  (c, m3, 1, 'Startup pricing, the basics', 'lesson', 'live', false, 35, '35 minutes', 'https://www.youtube.com/watch?v=jwXlo9gy_k4',
$b$Pricing is the lever most founders pull last and should pull first. This talk covers the basics: what a price says about you, why most founders charge too little, and how to test a higher one.

## Points to take away

- Your price is part of your product. It tells people who it is for.
- Charging too little is more common, and more dangerous, than charging too much.
- Test prices with real buyers, not with surveys.

*Video: Kevin Hale, Startup Pricing 101, Y Combinator, on YouTube.*$b$),
  (c, m3, 2, 'One price list, many markets', 'lesson', 'live', false, 12, '12 minutes', 'https://vimeo.com/442228029',
$b$The same service is worth different amounts in different markets, and buyers compare across borders. You need prices that make sense in each place and that you can explain when somebody notices the difference.

## Three ways to do it

- **One price everywhere**, in one currency. Simple, and fair to look at, but it can price you out of some markets.
- **A price per market**, set from what local alternatives cost. Fits each market, but needs a reason you can say out loud.
- **The same price, different packages.** Keep the headline price and change what is included.

## Work it through

Use the pricing worksheet in this lesson to set out your prices for three markets side by side.

*Video: Per Sjofors on Data-Driven Pricing Strategy, on Vimeo.*$b$),
  (c, m3, 3, 'Quiz: pricing', 'quiz', 'live', false, 3, '3 minutes', null,
$b$Three questions on pricing. You need two right to pass.$b$);

  select id into q2 from lessons where course_id = c and title = 'Quiz: pricing';

  -- ------------------------------------------------------ module four
  insert into lessons (course_id, module_id, position, title, kind, status, is_preview, minutes, duration, body) values
  (c, m4, 1, 'Your ninety day plan', 'lesson', 'live', false, 15, '15 minutes',
$b$The first ninety days in a new market decide a lot. This lesson turns the course into a plan you can follow.

## Weeks one to four: listen

- Ten customer conversations, written up the same day
- Join your Village and introduce yourself
- Find out what the licence, the bank and the visa each need

## Weeks five to eight: test

- One prototype or pilot in front of real buyers
- A first price, and one higher price, tested on real offers
- Your first paid customer, even a small one

## Weeks nine to twelve: decide

- Keep going, change direction, or stop, based on what buyers did
- If you keep going: the licence, the account and the first hire
- Share what you learned with your Village

The planner in this lesson lays the twelve weeks out on two pages.$b$),
  (c, m4, 2, 'Where to go from here', 'lesson', 'live', false, 5, '5 minutes',
$b$You have the method. The rest comes from people who have done it in the city you are in.

## Keep going

- **Your Village.** Post an Ask about whatever is stuck. Somebody has usually been there.
- **Market pathways.** Step by step routes into a country, written by members who took them.
- **Market Exploration.** Ask members elsewhere about a market before you go.
- **More courses.** Learning has short courses from members on setup, pricing and more.

## Your certificate

Finish this lesson and every lesson is done, so your certificate is issued. You can save it as a PDF, print it, or share its link: anybody can check it is real.

Thank you for taking the course. Leave a review on the course page; it helps the next founder decide.$b$);

  -- ---------------------------------------------------------- quizzes
  select id into q1 from lessons where course_id = c and title = 'Quiz: customer conversations';
  update lessons set pass_percent = 60 where id in (q1, q2);

  insert into quiz_questions (lesson_id, position, prompt, options, answer, explain) values
  (q1, 1, 'Which question tells you most about a customer''s problem?',
     array['Would you use a product that solved this?', 'When did this last happen, and what did you do about it?', 'How much would you pay for my idea?'],
     1, 'Asking about what they actually did gives you evidence. Asking whether they would use something gives you politeness.'),
  (q1, 2, 'What should a customer conversation mostly be about?',
     array['Your product and its features', 'Their problem and how they handle it today', 'Your prices'],
     1, 'Keep it on their problem. Your idea can wait until you understand it.'),
  (q1, 3, 'In a market where people avoid saying no, how do you tell real interest?',
     array['Ask them to rate the idea from one to ten', 'Ask for a small next step, such as an introduction, and see whether they follow through', 'Count how many said yes'],
     1, 'A small commitment, kept, says more than any answer given out of politeness.');

  insert into quiz_questions (lesson_id, position, prompt, options, answer, explain) values
  (q2, 1, 'What is the more common pricing mistake for new founders?',
     array['Charging too much', 'Charging too little', 'Changing prices too often'],
     1, 'Most founders undercharge. It feels safe, and it quietly makes the business harder to run.'),
  (q2, 2, 'What is the best way to test a price?',
     array['A survey asking what people would pay', 'Real offers to real buyers at that price', 'Copying the biggest competitor'],
     1, 'People answer surveys generously and pay carefully. Only a real offer tells you.'),
  (q2, 3, 'You keep one headline price but change what is included per market. What is that called in the lesson?',
     array['A price per market', 'One price everywhere', 'The same price, different packages'],
     2, 'Same price, different packages: the headline stays the same and the contents fit the market.');

  -- -------------------------------------- the live workshop's sessions
  select id into live from courses where slug = 'sample-pricing-across-markets';
  if live is not null then
    update courses set capacity = 30 where id = live;
    delete from course_sessions where course_id = live;
    insert into course_sessions (course_id, position, title, starts_at, ends_at) values
      (live, 1, 'Session 1: your price list today', '2026-12-16 15:00+00', '2026-12-16 16:30+00'),
      (live, 2, 'Session 2: three markets, three prices', '2026-12-18 15:00+00', '2026-12-18 16:30+00'),
      (live, 3, 'Session 3: explaining the difference to a client', '2027-01-07 15:00+00', '2027-01-07 16:00+00');
  end if;

  perform toggle_sample_triggers(true);
end $$;

drop function toggle_sample_triggers(boolean);

-- What was made.
select m.position as module, m.title as module_title, l.position, l.title, l.kind,
       l.is_preview as preview, l.minutes,
       case when l.video_url like '%youtube%' then 'YouTube' when l.video_url like '%vimeo%' then 'Vimeo' else '' end as video,
       (select count(*) from quiz_questions q where q.lesson_id = l.id) as questions
  from lessons l
  join course_modules m on m.id = l.module_id
  join courses c on c.id = l.course_id
 where c.slug = 'sample-new-market-playbook'
 order by m.position, l.position;

-- To take it out:
--   delete from courses where slug = 'sample-new-market-playbook';
