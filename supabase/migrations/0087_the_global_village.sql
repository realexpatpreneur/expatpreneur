-- The Global Village

-- Kristiane, November 2026: some members never come to local, in-person
-- events but take part in everything online and global. Growing only
-- through local Villages also ties growth to finding a solid Local Admin
-- in every city. So the Global Village is a Village of its own: somebody
-- can belong to it without belonging to any city.

-- Three ways to take part, which she means to price separately later:
--   local   their own Village only
--   global  the Global Village only
--   both    their own Village and the Global Village
-- While payments are set aside (0086) the choice is recorded and nothing
-- is closed by it: everybody in place still sees everything.

-- The Global Village is an ordinary row in villages with kind 'global',
-- so Circles, events, the Directory, Ask and Offer, the balance limit
-- and every admin screen work for it without a second code path. Its
-- Circles meet online and keep their own WhatsApp group, like any other.
-- Nobody is its Local Admin. Requests for it reach the Global team, who
-- already see every request and approve them.

-- ------------------------------------------------------- what a Village is

alter table villages
  add column if not exists kind text not null default 'local';

alter table villages drop constraint if exists villages_kind_check;
alter table villages
  add constraint villages_kind_check check (kind in ('local', 'global'));

comment on column villages.kind is
  'local for a city; global for the Global Village, which belongs to no '
  'city. There is one global row (0087).';

-- One Global Village, never two.
create unique index if not exists one_global_village
  on villages (kind) where kind = 'global';

insert into villages (slug, name, city, country, timezone, status, kind, summary, cover_url, launched_on)
values (
  'global',
  'Global',
  'Online',
  'Worldwide',
  'UTC',
  'open',
  'global',
  'For founders who work across borders and take part online, wherever they live: global events, online Circles and members in every Village.',
  '/brand/members.jpg',
  current_date
)
on conflict (slug) do update set kind = 'global';

-- ------------------------------------------------ local, global or both

alter table applications
  add column if not exists scope text not null default 'local';
alter table applications drop constraint if exists applications_scope_check;
alter table applications
  add constraint applications_scope_check check (scope in ('local', 'global', 'both'));

comment on column applications.scope is
  'What the applicant asked for: their Village only, the Global Village '
  'only, or both. Copied onto the profile on approval.';

-- On a profile it may be empty: everybody who joined before 0087 never
-- chose, and is asked in Settings rather than having a choice made for
-- them.
alter table profiles
  add column if not exists scope text;
alter table profiles drop constraint if exists profiles_scope_check;
alter table profiles
  add constraint profiles_scope_check
  check (scope is null or scope in ('local', 'global', 'both'));

comment on column profiles.scope is
  'local, global or both, as chosen by the member. Null for members who '
  'joined before 0087 and have not chosen yet. Recorded for the three '
  'plans Kristiane described; while payments are off it closes nothing.';

-- A member may change their own choice. Profiles carry column grants for
-- the member's own connection (0015 and later), so the new column needs
-- its own.
grant select (scope) on profiles to authenticated;
grant update (scope) on profiles to authenticated;
grant select (kind) on villages to anon, authenticated;
