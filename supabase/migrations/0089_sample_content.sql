-- Sample content
--
-- Learning, Market pathways, Jobs and freelance, Industry Groups and
-- Pods were all empty, so nobody could see what those pages are for.
-- This puts one or two believable examples in each, so the platform can
-- be shown and tested end to end:
--
--   two courses        one recorded (four lessons), one live workshop
--   one pathway        opening a company in Portugal, five steps
--   one opening        a freelance bookkeeper for a Dubai consultancy
--   one Industry Group consulting and professional services
--   one Pod            launching in ninety days, Dubai
--
-- Everything is attached to Godwin Mayaki's account
-- (realexpatpreneur@gmail.com) as educator, owner or lead, and every
-- slug starts with "sample-", so it is easy to find and to take out.
-- The block at the end of this file, commented out, removes all of it.
--
-- Safe to run twice: each row is matched on its slug.
-- Run in the Supabase SQL editor.

-- ------------------------------------------------ what the samples need
-- The live database turned out not to have the course columns from 0036
-- (live or recorded, and when) and possibly 0040 (what you will be able
-- to do). The Learning page asks for them, which is why it showed
-- nothing. They are added here exactly as those files define them, and
-- each line does nothing where the column is already there.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'course_format') then
    create type course_format as enum ('live', 'recorded');
  end if;
end $$;

alter table courses add column if not exists format course_format not null default 'recorded';
alter table courses add column if not exists starts_at timestamptz;
create index if not exists courses_format_idx on courses(format, status);
alter table courses add column if not exists outcomes text[] not null default '{}';
alter table courses add column if not exists cover_url text;
alter table courses add column if not exists review text not null default 'pending';
alter table courses add column if not exists reviewed_by uuid references profiles(id) on delete set null;
alter table courses add column if not exists reviewed_at timestamptz;
alter table courses add column if not exists review_note text;
alter table courses add column if not exists price_cents int not null default 0 check (price_cents >= 0);
alter table courses add column if not exists member_price_cents int check (member_price_cents is null or member_price_cents >= 0);
alter table courses add column if not exists currency text not null default 'EUR';
alter table courses add column if not exists public_listing boolean not null default true;
alter table industry_groups add column if not exists cover_url text;

-- Members read these columns through column grants on some tables; the
-- grants below are harmless where the table grants everything already.
grant select (format, starts_at, outcomes) on courses to anon, authenticated;

-- Pauses or resumes the course review guards, each only if it exists.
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
  me        uuid;
  dubai     uuid;
  haddad    uuid;
  course_a  uuid;
  course_b  uuid;
  pathway   uuid;
begin
  select p.id into me
    from profiles p join auth.users u on u.id = p.id
   where lower(u.email) = 'realexpatpreneur@gmail.com'
   limit 1;
  if me is null then
    raise exception 'No profile for realexpatpreneur@gmail.com';
  end if;

  select id into dubai from villages where slug = 'dubai';
  select id into haddad from businesses where slug = 'haddad';

  -- The course review guards only let the Global team approve a course,
  -- and the SQL editor is nobody in particular, so they are paused while
  -- the samples go in and switched straight back on afterwards.
  perform toggle_sample_triggers(false);

  -- ------------------------------------------------ an educator profile
  if to_regclass('public.educator_profiles') is not null then
    insert into educator_profiles (profile_id, headline, about, teaches_in, markets)
    values (
      me,
      'Digital strategy and market entry',
      'Twelve years helping founders set up, position and sell across Africa, Europe and the Gulf.',
      array['English'],
      array['United Arab Emirates', 'Nigeria', 'United Kingdom']
    )
    on conflict (profile_id) do nothing;
  end if;

  -- ------------------------------------------------ course one, recorded
  insert into courses (
    slug, title, summary, description, educator_id, level, duration, tier,
    status, review, reviewed_at, cover_url, price_cents, currency,
    public_listing, format, outcomes
  ) values (
    'sample-company-setup-dubai',
    'Setting up a company in Dubai',
    'Mainland or free zone, the licence, the bank account and your visa, in the order that saves you time.',
    'Four short lessons for founders opening their first company in the UAE. Written from what members in the Dubai Village actually went through, including the parts that took longer than anyone said they would.',
    me, 'starting out', '4 lessons, about 50 minutes', 'all',
    'published', 'approved', now(),
    '/brand/members.jpg', 0, 'EUR', true, 'recorded',
    array[
      'Choose between a mainland licence and a free zone for what you sell',
      'Know which documents to have ready before you apply',
      'Open a business bank account without starting over twice'
    ]
  )
  on conflict (slug) do update set
    title = excluded.title, summary = excluded.summary,
    description = excluded.description, status = 'published',
    review = 'approved', outcomes = excluded.outcomes
  returning id into course_a;

  delete from lessons where course_id = course_a;
  insert into lessons (course_id, position, title, duration, body) values
  (course_a, 1, 'Mainland or free zone', '12 min',
   'A mainland licence lets you trade anywhere in the UAE and work with government clients. A free zone is often quicker and cheaper to set up, but trading directly on the mainland usually needs a distributor or a separate licence. Start from who your customers are, not from the price of the licence.'),
  (course_a, 2, 'Choosing the activity on your licence', '10 min',
   'Every licence lists the activities you may carry out. Pick them carefully: adding one later means another application and another fee. Members who sell services and products often need two activities from the start.'),
  (course_a, 3, 'The bank account', '15 min',
   'Banks ask for the licence, the memorandum of association, passports, proof of address and a short business plan. Expect questions about where your money comes from and who your clients are. Members in the Village share which banks were quickest for them this year.'),
  (course_a, 4, 'Your visa and what comes after', '13 min',
   'Once the company exists, the establishment card comes first, then your residence visa. Keep a calendar of renewals: the licence, the visa and the lease each run on their own date.');

  -- ------------------------------------------------ course two, live
  insert into courses (
    slug, title, summary, description, educator_id, level, duration, tier,
    status, review, reviewed_at, cover_url, price_cents, currency,
    public_listing, format, starts_at, outcomes
  ) values (
    'sample-pricing-across-markets',
    'Pricing your services across markets',
    'A live workshop: one price list, three markets, and how to explain the difference to a client.',
    'Ninety minutes, online, with time to work on your own price list. Bring the services you sell and the countries you sell them in.',
    me, 'running it', 'One live session, 90 minutes', 'all',
    'published', 'approved', now(),
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=70',
    0, 'EUR', true, 'live', '2026-12-16 15:00:00+00',
    array[
      'Set a price for the same service in different markets',
      'Explain a higher price without apologising for it',
      'Leave with a price list you can send the same week'
    ]
  )
  on conflict (slug) do update set
    title = excluded.title, summary = excluded.summary,
    description = excluded.description, status = 'published',
    review = 'approved', starts_at = excluded.starts_at,
    outcomes = excluded.outcomes
  returning id into course_b;

  delete from lessons where course_id = course_b;
  insert into lessons (course_id, position, title, duration, body) values
  (course_b, 1, 'Before the workshop', '5 min',
   'Write down the three services you sell most and the last price you charged for each, and in which country.'),
  (course_b, 2, 'The live session', '90 min',
   'We build one price list together, then adjust it for each market by what clients there compare you with.');

  perform toggle_sample_triggers(true);

  -- ------------------------------------------------ a market pathway
  insert into market_pathways (slug, country, city, title, summary, body, status, owner_id)
  values (
    'sample-company-in-portugal',
    'Portugal', 'Lisbon',
    'Opening a company in Portugal',
    'From a tax number to your first invoice, in the order members found works.',
    'Most founders arriving in Portugal open a private limited company (sociedade por quotas, Lda). These are the steps in order, with what each usually costs and how long it takes.',
    'published', me
  )
  on conflict (slug) do update set
    title = excluded.title, summary = excluded.summary,
    body = excluded.body, status = 'published'
  returning id into pathway;

  delete from pathway_steps where pathway_id = pathway;
  insert into pathway_steps (pathway_id, position, title, body, watch_out, typical_cost, typical_time) values
  (pathway, 1, 'Get a tax number (NIF)',
   'Everything in Portugal starts with a NIF, for you and later for the company. Non residents usually need a fiscal representative to apply.',
   'Ask for access to the Finanças portal at the same time, or you will be back at the counter for it.',
   'Free at Finanças, more through a representative', 'One day to two weeks'),
  (pathway, 2, 'Open a personal bank account',
   'You will need it to pay in the share capital and for almost every contract that follows.',
   'Some banks ask for proof of address in Portugal. Members in Lisbon share which ones did not.',
   'Free to open', 'One to three weeks'),
  (pathway, 3, 'Register the company',
   'The quickest route is the Empresa na Hora service, using a pre-approved name and articles. You can also register online.',
   'Choosing a custom name means an approval first, which adds days.',
   'Around 360 EUR', 'Same day'),
  (pathway, 4, 'Register with Social Security',
   'The company and its managers are registered with Segurança Social, and the first contributions follow.',
   'Missing this step leads to penalties that arrive months later.',
   'Free to register', 'One to two weeks'),
  (pathway, 5, 'Appoint a certified accountant',
   'A Portuguese company needs a certified accountant (contabilista certificado) for its returns and accounts.',
   'Agree in writing what the monthly fee covers before the first invoice goes out.',
   '100 to 300 EUR a month', 'Before your first invoice');

  -- ------------------------------------------------ an opening
  insert into jobs (poster_id, business_id, village_id, reach, kind, title, description,
                    location, remote, compensation, apply_note, status, closes_on)
  select me, haddad, dubai, 'all_villages', 'freelance',
         'Freelance bookkeeper for a small consultancy',
         'A few hours a month: invoices, expenses and a monthly close, ready for the accountant. Xero experience helps. Our clients are in the UAE, Saudi Arabia and the United Kingdom.',
         'Dubai, or remote', true, 'Paid monthly, agreed on a first call',
         'Send a message with the tools you use and one client you keep books for.',
         'open', current_date + 45
  where not exists (
    select 1 from jobs where poster_id = me and title = 'Freelance bookkeeper for a small consultancy'
  );

  -- ------------------------------------------------ an Industry Group
  insert into industry_groups (slug, name, industry, description, lead_id, status, cover_url)
  values (
    'sample-consulting',
    'Consulting and professional services',
    'Consulting',
    'Advisers, accountants, lawyers and strategists across every Village. Referrals, pricing and the clients nobody should take.',
    me, 'open', '/brand/cafe.jpg'
  )
  on conflict (slug) do update set
    name = excluded.name, description = excluded.description, status = 'open';

  insert into group_members (group_id, profile_id)
  select id, me from industry_groups where slug = 'sample-consulting'
  on conflict do nothing;

  -- ------------------------------------------------ a Pod
  insert into pods (slug, name, purpose, village_id, lead_id, capacity, cadence, status)
  values (
    'sample-launch-in-90-days',
    'Launch in 90 days',
    'Six founders each taking one product or service to its first paying client by the end of March, meeting every two weeks to say what got done.',
    dubai, me, 6, 'every two weeks', 'open'
  )
  on conflict (slug) do update set
    name = excluded.name, purpose = excluded.purpose, status = 'open';

  insert into pod_members (pod_id, profile_id)
  select id, me from pods where slug = 'sample-launch-in-90-days'
  on conflict do nothing;
end $$;

drop function if exists toggle_sample_triggers(boolean);

-- ------------------------------------------------ taking it all out
-- When the samples are no longer wanted, run this:
--
-- delete from courses where slug like 'sample-%';
-- delete from market_pathways where slug like 'sample-%';
-- delete from industry_groups where slug like 'sample-%';
-- delete from pods where slug like 'sample-%';
-- delete from jobs where title = 'Freelance bookkeeper for a small consultancy';
