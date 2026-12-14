-- ExpatPreneurs Global: a TEST Village for filming the workspace videos.
--
-- Eight TEST people, every one marked "(TEST)" in their name, with sign in
-- accounts at realexpatpreneur+test-...@gmail.com. Nobody knows their
-- passwords: the Global team reaches them with "Sign in as".
--
--   Amara Okafor (TEST)       a member                       Member space
--   Daniel Moreau (TEST)      hosts TEST Circle 1            Leader tools
--   Priya Raman (TEST)        leads the TEST Pod and Group   Pods and Groups
--   Lucas Ferreira (TEST)     an Educator, with a draft course
--   Sofia Lindqvist (TEST)    the Local Admin of TEST Village
--   Kwame, Mei and Omar (TEST) fill out the lists; Omar is not in a Circle yet
--
-- TEST Village is Paused, so it is not on the public website, and the
-- TEST people are kept off the public site and out of other Villages'
-- directories. The TEST Pod, Industry Group and business are seen by
-- members everywhere while they exist, as all Pods, Groups and
-- businesses are. Remove the lot afterwards with
-- remove_test_village_for_videos.sql.
--
-- Safe to run more than once.

-- ------------------------------------------------------------ sign in accounts

with people(id, email) as (values
  ('7e570000-0000-4000-8000-000000000001'::uuid, 'realexpatpreneur+test-member@gmail.com'),
  ('7e570000-0000-4000-8000-000000000002'::uuid, 'realexpatpreneur+test-circlehost@gmail.com'),
  ('7e570000-0000-4000-8000-000000000003'::uuid, 'realexpatpreneur+test-podlead@gmail.com'),
  ('7e570000-0000-4000-8000-000000000004'::uuid, 'realexpatpreneur+test-educator@gmail.com'),
  ('7e570000-0000-4000-8000-000000000005'::uuid, 'realexpatpreneur+test-localadmin@gmail.com'),
  ('7e570000-0000-4000-8000-000000000006'::uuid, 'realexpatpreneur+test-kwame@gmail.com'),
  ('7e570000-0000-4000-8000-000000000007'::uuid, 'realexpatpreneur+test-mei@gmail.com'),
  ('7e570000-0000-4000-8000-000000000008'::uuid, 'realexpatpreneur+test-omar@gmail.com')
)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
select '00000000-0000-0000-0000-000000000000', p.id, 'authenticated', 'authenticated', p.email,
       extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
       '', '', '', '', '', '', '', ''
  from people p
on conflict (id) do nothing;

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now()
  from auth.users u
 where u.id::text like '7e570000-0000-4000-8000-0000000000%'
   and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

-- ------------------------------------------------------------ the Village and its Circle

insert into villages (id, slug, name, city, country, timezone, status, summary, welcome_message, launched_on)
values ('7e570000-0000-4000-8000-0000000000a1', 'test-village', 'TEST', 'Lisbon', 'Portugal', 'Europe/Lisbon', 'paused',
        'A TEST Village for filming the workspace videos.',
        'Welcome to TEST Village. Say hello on the feed and come to the next meetup.', current_date - 120)
on conflict (id) do nothing;

insert into circles (id, village_id, name)
values ('7e570000-0000-4000-8000-0000000000c1', '7e570000-0000-4000-8000-0000000000a1', 'TEST Circle 1')
on conflict (id) do nothing;

-- ------------------------------------------------------------ the people

insert into profiles (
  id, full_name, email, headline, bio, village_id, circle_id, status, plan,
  complimentary, complimentary_reason, complimentary_at, industry, business_name,
  nationalities, languages, lived_in, markets_known, can_help_with, looking_for,
  public_profile, findable_elsewhere, joined_on, time_zone, scope
)
values
  ('7e570000-0000-4000-8000-000000000001', 'Amara Okafor (TEST)', 'realexpatpreneur+test-member@gmail.com',
   'Founder, Okafor Kitchen (TEST)', 'A TEST member. Moved to Lisbon to open a West African kitchen and catering business.',
   '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1', 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Food and Drink', 'Okafor Kitchen (TEST)',
   '{Nigerian}', '{English,Portuguese}', '{Nigeria,United Kingdom,Portugal}', '{Portugal,Nigeria}',
   'Catering for events, and what it takes to open a food business in Portugal.',
   'A good accountant, and a supplier for West African spices in Europe.',
   false, false, current_date - 90, 'Europe/Lisbon', 'both'),
  ('7e570000-0000-4000-8000-000000000002', 'Daniel Moreau (TEST)', 'realexpatpreneur+test-circlehost@gmail.com',
   'Brand designer (TEST)', 'A TEST member who hosts TEST Circle 1.',
   '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1', 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Design', 'Moreau Studio (TEST)',
   '{French}', '{French,English}', '{France,Portugal}', '{France,Portugal}',
   'Brand identity, logos and packaging.', 'Clients launching in Portugal.',
   false, false, current_date - 110, 'Europe/Lisbon', 'both'),
  ('7e570000-0000-4000-8000-000000000003', 'Priya Raman (TEST)', 'realexpatpreneur+test-podlead@gmail.com',
   'Growth consultant (TEST)', 'A TEST member who leads the TEST Pod and the TEST Industry Group.',
   '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1', 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Consulting', 'Raman Growth (TEST)',
   '{Indian}', '{English,Hindi}', '{India,Singapore,Portugal}', '{India,Portugal}',
   'Go to market plans and pricing.', 'Founders ready to grow past their first market.',
   false, false, current_date - 100, 'Europe/Lisbon', 'both'),
  ('7e570000-0000-4000-8000-000000000004', 'Lucas Ferreira (TEST)', 'realexpatpreneur+test-educator@gmail.com',
   'Accountant and Educator (TEST)', 'A TEST Educator who teaches tax and bookkeeping for new businesses in Portugal.',
   '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1', 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Finance', 'Ferreira Contas (TEST)',
   '{Brazilian}', '{Portuguese,English}', '{Brazil,Portugal}', '{Brazil,Portugal}',
   'Setting up a company in Portugal, VAT and bookkeeping.', 'Members who want to learn the basics properly.',
   false, false, current_date - 95, 'Europe/Lisbon', 'both'),
  ('7e570000-0000-4000-8000-000000000005', 'Sofia Lindqvist (TEST)', 'realexpatpreneur+test-localadmin@gmail.com',
   'Community builder (TEST)', 'The TEST Local Admin of TEST Village.',
   '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1', 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Events', 'Lindqvist Events (TEST)',
   '{Swedish}', '{Swedish,English,Portuguese}', '{Sweden,Portugal}', '{Sweden,Portugal}',
   'Events, venues and meeting people in Lisbon.', 'Speakers for the Village meetups.',
   false, false, current_date - 118, 'Europe/Lisbon', 'both'),
  ('7e570000-0000-4000-8000-000000000006', 'Kwame Mensah (TEST)', 'realexpatpreneur+test-kwame@gmail.com',
   'Software developer (TEST)', 'A TEST member.',
   '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1', 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Technology', 'Mensah Apps (TEST)',
   '{Ghanaian}', '{English}', '{Ghana,Germany,Portugal}', '{Ghana,Portugal}',
   'Websites and apps.', 'A co-founder for a fintech idea.',
   false, false, current_date - 80, 'Europe/Lisbon', 'both'),
  ('7e570000-0000-4000-8000-000000000007', 'Mei Tanaka (TEST)', 'realexpatpreneur+test-mei@gmail.com',
   'Photographer (TEST)', 'A TEST member.',
   '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-0000000000c1', 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Media', 'Tanaka Photo (TEST)',
   '{Japanese}', '{Japanese,English}', '{Japan,Portugal}', '{Japan,Portugal}',
   'Portraits and product photography.', 'Brands to work with.',
   false, false, current_date - 60, 'Europe/Lisbon', 'both'),
  ('7e570000-0000-4000-8000-000000000008', 'Omar Haddad (TEST)', 'realexpatpreneur+test-omar@gmail.com',
   'Import and export (TEST)', 'A TEST member who has just joined and is not in a Circle yet.',
   '7e570000-0000-4000-8000-0000000000a1', null, 'active', 'member',
   true, 'TEST account for the workspace videos', now(), 'Trade', 'Haddad Trading (TEST)',
   '{Lebanese}', '{Arabic,French,English}', '{Lebanon,France,Portugal}', '{Lebanon,Portugal}',
   'Shipping and customs.', 'Buyers in Portugal.',
   false, false, current_date - 5, 'Europe/Lisbon', 'both')
on conflict (id) do nothing;

-- ------------------------------------------------------------ roles

-- The Circle Host and the Pod and Group lead are named on the Circle,
-- Pod and Group below, and their roles follow from that (0107, 0108).
update circles set host_id = '7e570000-0000-4000-8000-000000000002'
 where id = '7e570000-0000-4000-8000-0000000000c1' and host_id is null;

insert into member_roles (profile_id, role, scope, scope_id, review_on)
select v.profile_id, v.role::app_role, 'village', '7e570000-0000-4000-8000-0000000000a1', current_date + 365
  from (values ('7e570000-0000-4000-8000-000000000005'::uuid, 'local_admin'),
               ('7e570000-0000-4000-8000-000000000004'::uuid, 'educator')) as v(profile_id, role)
 where not exists (
   select 1 from member_roles r
    where r.profile_id = v.profile_id and r.role = v.role::app_role and r.ended_at is null
 );

-- ------------------------------------------------------------ a Pod and an Industry Group

insert into pods (id, slug, name, purpose, lead_id, capacity, cadence, status, ends_on)
values ('7e570000-0000-4000-8000-0000000000b1', 'test-pod-launching-in-portugal', 'TEST Pod: Launching in Portugal',
        'A TEST Pod. Six founders keeping each other on track through their first year in Portugal.',
        '7e570000-0000-4000-8000-000000000003', 6, 'fortnightly', 'open', current_date + 180)
on conflict (id) do nothing;

insert into pod_members (pod_id, profile_id)
select '7e570000-0000-4000-8000-0000000000b1', id from profiles
 where id in ('7e570000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000001',
              '7e570000-0000-4000-8000-000000000006', '7e570000-0000-4000-8000-000000000007')
on conflict do nothing;

insert into industry_groups (id, slug, name, industry, description, lead_id, status)
values ('7e570000-0000-4000-8000-0000000000b2', 'test-group-food-and-drink', 'TEST Industry Group: Food and Drink', 'Food and Drink',
        'A TEST Industry Group for people running restaurants, catering and food brands.',
        '7e570000-0000-4000-8000-000000000003', 'open')
on conflict (id) do nothing;

insert into group_members (group_id, profile_id)
select '7e570000-0000-4000-8000-0000000000b2', id from profiles
 where id in ('7e570000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000001')
on conflict do nothing;

-- Somebody waiting to join each, for the lead to answer.
insert into join_requests (id, kind, thing_id, profile_id, note)
values
  ('7e570000-0000-4000-8000-000000000201', 'pod', '7e570000-0000-4000-8000-0000000000b1', '7e570000-0000-4000-8000-000000000008',
   'TEST request. I am in my first year here and would love a group to keep me honest.'),
  ('7e570000-0000-4000-8000-000000000202', 'group', '7e570000-0000-4000-8000-0000000000b2', '7e570000-0000-4000-8000-000000000006',
   'TEST request. I build ordering apps for restaurants.')
on conflict (id) do nothing;

-- ------------------------------------------------------------ the Village feed, news and resources

insert into asks (id, author_id, kind, reach, village_id, category, title, body, created_at)
values
  ('7e570000-0000-4000-8000-000000000101', '7e570000-0000-4000-8000-000000000001', 'ask', 'village', '7e570000-0000-4000-8000-0000000000a1', null,
   'TEST: Who can recommend an accountant for a small food business?',
   'TEST ask. I am registering a catering company this month and need an accountant who knows food businesses in Lisbon.', now() - interval '2 days'),
  ('7e570000-0000-4000-8000-000000000102', '7e570000-0000-4000-8000-000000000007', 'offer', 'village', '7e570000-0000-4000-8000-0000000000a1', null,
   'TEST: Free headshots for TEST Village members this month',
   'TEST offer. I have three free portrait sessions left this month. Reply and I will send times.', now() - interval '4 days'),
  ('7e570000-0000-4000-8000-000000000103', '7e570000-0000-4000-8000-000000000008', 'introduction', 'village', '7e570000-0000-4000-8000-0000000000a1', null,
   'Omar has joined',
   'TEST introduction. What I can help with: shipping and customs between the Middle East and Portugal.', now() - interval '5 days')
on conflict (id) do nothing;

insert into ask_replies (id, ask_id, author_id, body, created_at)
values ('7e570000-0000-4000-8000-000000000111', '7e570000-0000-4000-8000-000000000101', '7e570000-0000-4000-8000-000000000004',
        'TEST reply. Happy to help, Amara. Send me a message and we can talk this week.', now() - interval '1 day')
on conflict (id) do nothing;

insert into announcements (id, village_id, author_id, title, body, sent_at, created_at)
values ('7e570000-0000-4000-8000-000000000121', '7e570000-0000-4000-8000-0000000000a1', '7e570000-0000-4000-8000-000000000005',
        'TEST: The January meetup is confirmed',
        'TEST announcement. Our next meetup is confirmed. Details are on the Events page, and places are limited.',
        now() - interval '3 days', now() - interval '3 days')
on conflict (id) do nothing;

insert into resources (id, village_id, kind, title, description, url, created_by)
values
  ('7e570000-0000-4000-8000-000000000131', '7e570000-0000-4000-8000-0000000000a1', 'guide',
   'TEST guide: Opening a company in Portugal', 'TEST resource. The steps, the paperwork and what each costs.',
   'https://expatpreneur.vercel.app/', '7e570000-0000-4000-8000-000000000005'),
  ('7e570000-0000-4000-8000-000000000132', '7e570000-0000-4000-8000-0000000000a1', 'template',
   'TEST template: First year budget', 'TEST resource. A simple budget for your first twelve months.',
   'https://expatpreneur.vercel.app/', '7e570000-0000-4000-8000-000000000005')
on conflict (id) do nothing;

-- ------------------------------------------------------------ events

insert into events (id, slug, village_id, host_id, title, description, starts_at, ends_at, timezone, venue, address,
                    visibility, audience, audience_id, capacity, status)
values
  ('7e570000-0000-4000-8000-0000000000f1', 'test-village-january-meetup', '7e570000-0000-4000-8000-0000000000a1',
   '7e570000-0000-4000-8000-000000000005', 'TEST Village January meetup',
   'TEST event. Our monthly meetup: twenty minutes of introductions, then an open floor for asks and offers.',
   date_trunc('day', now()) + interval '24 days' + interval '18 hours', date_trunc('day', now()) + interval '24 days' + interval '20 hours 30 minutes',
   'Europe/Lisbon', 'TEST venue, Lisbon', 'Rua de Exemplo 1, Lisbon (TEST)',
   'private', 'village', '7e570000-0000-4000-8000-0000000000a1', 40, 'published'),
  ('7e570000-0000-4000-8000-0000000000f2', 'test-circle-1-breakfast', '7e570000-0000-4000-8000-0000000000a1',
   '7e570000-0000-4000-8000-000000000002', 'TEST Circle 1 breakfast',
   'TEST event. A quiet breakfast for TEST Circle 1.',
   date_trunc('day', now()) + interval '10 days' + interval '9 hours', date_trunc('day', now()) + interval '10 days' + interval '10 hours 30 minutes',
   'Europe/Lisbon', 'TEST cafe, Lisbon', 'Praca de Exemplo 2, Lisbon (TEST)',
   'private', 'circle', '7e570000-0000-4000-8000-0000000000c1', 12, 'published')
on conflict (id) do nothing;

insert into event_registrations (id, event_id, profile_id, status)
values
  ('7e570000-0000-4000-8000-000000000141', '7e570000-0000-4000-8000-0000000000f1', '7e570000-0000-4000-8000-000000000006', 'confirmed'),
  ('7e570000-0000-4000-8000-000000000142', '7e570000-0000-4000-8000-0000000000f1', '7e570000-0000-4000-8000-000000000007', 'confirmed'),
  ('7e570000-0000-4000-8000-000000000143', '7e570000-0000-4000-8000-0000000000f2', '7e570000-0000-4000-8000-000000000002', 'confirmed')
on conflict (id) do nothing;

-- ------------------------------------------------------------ a business and a job

insert into businesses (id, slug, owner_id, village_id, name, tagline, description, industry, public, serves, services, offer)
values ('7e570000-0000-4000-8000-0000000000a2', 'test-okafor-kitchen', '7e570000-0000-4000-8000-000000000001',
        '7e570000-0000-4000-8000-0000000000a1', 'Okafor Kitchen (TEST)', 'TEST business. West African catering in Lisbon.',
        'TEST business. Catering for offices, weddings and events across Lisbon.', 'Food and Drink', false,
        '{Portugal}', '{Catering,Private dining}', 'TEST offer. Ten percent off a first event for members.')
on conflict (id) do nothing;

insert into jobs (id, poster_id, business_id, village_id, reach, kind, title, description, location, remote, compensation, closes_on)
values ('7e570000-0000-4000-8000-0000000000a3', '7e570000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-0000000000a2',
        '7e570000-0000-4000-8000-0000000000a1', 'village', 'freelance', 'TEST: Freelance event chef for weekends',
        'TEST job. Two weekends a month, cooking for events of up to eighty guests.', 'Lisbon', false, 'Paid per event', current_date + 30)
on conflict (id) do nothing;

-- ------------------------------------------------------------ the Educator and a draft course

insert into educator_profiles (profile_id, headline, about)
values ('7e570000-0000-4000-8000-000000000004', 'Accountant for new businesses in Portugal (TEST)',
        'TEST Educator profile. Fifteen years helping founders set up and stay on the right side of the tax office.')
on conflict (profile_id) do nothing;

insert into courses (id, slug, title, summary, description, educator_id, level, tier, status, format, price_cents, member_price_cents, currency, outcomes)
values ('7e570000-0000-4000-8000-0000000000d1', 'test-tax-basics-portugal', 'TEST: Tax basics for a new business in Portugal',
        'TEST course. What to register, what to keep and what to pay in your first year.',
        'TEST course. A short recorded course for founders who have just opened a company in Portugal.',
        '7e570000-0000-4000-8000-000000000004', 'Beginner', 'all', 'draft', 'recorded', 4900, 2900, 'EUR',
        '{Know which taxes apply to you,Keep the records the tax office asks for}')
on conflict (id) do nothing;

insert into course_modules (id, course_id, position, title)
values
  ('7e570000-0000-4000-8000-0000000000d2', '7e570000-0000-4000-8000-0000000000d1', 1, 'Getting set up'),
  ('7e570000-0000-4000-8000-0000000000d3', '7e570000-0000-4000-8000-0000000000d1', 2, 'Your first year')
on conflict (id) do nothing;

insert into lessons (id, course_id, module_id, position, title, body, minutes, is_preview, status)
values
  ('7e570000-0000-4000-8000-0000000000e1', '7e570000-0000-4000-8000-0000000000d1', '7e570000-0000-4000-8000-0000000000d2', 1,
   'TEST: Registering your company', 'TEST lesson. The forms, the order to do them in and how long each takes.', 12, true, 'live'),
  ('7e570000-0000-4000-8000-0000000000e2', '7e570000-0000-4000-8000-0000000000d1', '7e570000-0000-4000-8000-0000000000d2', 2,
   'TEST: VAT in plain words', 'TEST lesson. When you charge VAT, and when you do not.', 15, false, 'live'),
  ('7e570000-0000-4000-8000-0000000000e3', '7e570000-0000-4000-8000-0000000000d1', '7e570000-0000-4000-8000-0000000000d3', 1,
   'TEST: The records to keep', 'TEST lesson. What to keep, and for how long.', 10, false, 'live')
on conflict (id) do nothing;

-- ------------------------------------------------------------ messages, notifications and an invitation request

insert into messages (id, sender_id, recipient_id, body, created_at, read_at)
values
  ('7e570000-0000-4000-8000-000000000151', '7e570000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000001',
   'TEST message. Hi Amara, welcome to TEST Circle 1. Will you come to the breakfast next week?', now() - interval '2 days', now() - interval '2 days'),
  ('7e570000-0000-4000-8000-000000000152', '7e570000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000002',
   'TEST message. Thank you, Daniel. I will be there.', now() - interval '2 days' + interval '1 hour', now() - interval '1 day'),
  ('7e570000-0000-4000-8000-000000000153', '7e570000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000001',
   'TEST message. Saw your ask about an accountant. I can help, when suits you for a call?', now() - interval '20 hours', null)
on conflict (id) do nothing;

insert into notifications (id, profile_id, kind, title, body, link, created_at)
values
  ('7e570000-0000-4000-8000-000000000161', '7e570000-0000-4000-8000-000000000001', 'ask',
   'Lucas Ferreira (TEST) replied to your ask', 'TEST reply. Happy to help, Amara.', '/my-village', now() - interval '1 day'),
  ('7e570000-0000-4000-8000-000000000162', '7e570000-0000-4000-8000-000000000001', 'event',
   'TEST Circle 1 breakfast', 'A new event for your Circle.', '/events', now() - interval '3 days')
on conflict (id) do nothing;

insert into applications (id, full_name, email, city, country, village_id, business_name, industry, nationalities, languages, status, created_at)
values ('7e570000-0000-4000-8000-000000000171', 'Nadia Benali (TEST)', 'realexpatpreneur+test-applicant@gmail.com',
        'Lisbon', 'Portugal', '7e570000-0000-4000-8000-0000000000a1', 'Benali Interiors (TEST)', 'Design',
        '{Moroccan}', '{Arabic,French,English}', 'with_local', now() - interval '1 day')
on conflict (id) do nothing;

-- ------------------------------------------------------------ check

select p.full_name, p.email, coalesce(string_agg(r.role::text, ', '), 'member') as roles
  from profiles p
  left join member_roles r on r.profile_id = p.id and r.ended_at is null
 where p.id::text like '7e570000-0000-4000-8000-0000000000%'
 group by p.full_name, p.email
 order by p.full_name;
