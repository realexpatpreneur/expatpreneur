-- ExpatPreneurs Global: the page builder.
--
-- A page is now a tree of sections, columns and widgets, built on a
-- canvas. The version the public sees and the version being worked on
-- are kept apart, so editing a live page changes nothing until it is
-- published. Every save and every publish is kept as a revision, sections
-- and whole pages can be saved as templates, and the site header and
-- footer are pages of their own kind.
--
-- Run after 0105_tester_program.sql. Safe to run more than once.

-- ------------------------------------------------------------------ pages

alter table pages add column if not exists kind text not null default 'page';
alter table pages drop constraint if exists pages_kind_check;
alter table pages add constraint pages_kind_check check (kind in ('page', 'header', 'footer'));

-- The published tree. The old "blocks" column stays for pages published
-- before the builder, which keep showing until they are published again.
alter table pages add column if not exists doc jsonb;
-- A tree waiting for its time, and the time.
alter table pages add column if not exists scheduled_doc jsonb;
alter table pages add column if not exists publish_at timestamptz;

alter table pages add column if not exists share_image text;
alter table pages add column if not exists noindex boolean not null default false;
-- Pages that exist in the code (the home page, How it works...) keep
-- their address and cannot be deleted.
alter table pages add column if not exists builtin boolean not null default false;
alter table pages add column if not exists published_at timestamptz;
alter table pages add column if not exists published_by uuid references profiles(id) on delete set null;

update pages set builtin = true where kind = 'page' and builtin = false
  and slug in ('home', 'how', 'membership', 'privacy', 'terms', 'cookies', 'discover', 'villages',
               'events', 'businesses', 'learning', 'media', 'watch', 'apply', 'contact', 'members');

-- One page per address.
create unique index if not exists pages_path_unique on pages (path) where kind = 'page';

-- The header and the footer, empty and in draft until somebody builds them.
insert into pages (slug, title, path, kind, status, builtin)
values ('site-header', 'Site header', '#header', 'header', 'draft', true),
       ('site-footer', 'Site footer', '#footer', 'footer', 'draft', true)
on conflict (slug) do nothing;

-- A scheduled page is public from its time onwards, without anybody
-- having to come back and press anything.
drop policy if exists pages_read on pages;
create policy pages_read on pages
  for select using (
    status = 'live'
    or (scheduled_doc is not null and publish_at is not null and publish_at <= now())
    or is_global_admin()
  );

-- ------------------------------------------------------------------ drafts

-- What is on the canvas. Only the Global team can see it.
create table if not exists page_drafts (
  slug        text primary key references pages(slug) on delete cascade on update cascade,
  doc         jsonb not null,
  updated_by  uuid references profiles(id) on delete set null,
  updated_at  timestamptz not null default now()
);
alter table page_drafts enable row level security;
drop policy if exists page_drafts_global on page_drafts;
create policy page_drafts_global on page_drafts
  for all using (is_global_admin()) with check (is_global_admin());

-- ------------------------------------------------------------------ revisions

create table if not exists page_revisions (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null references pages(slug) on delete cascade on update cascade,
  kind        text not null default 'saved' check (kind in ('saved', 'published', 'scheduled', 'restored', 'unpublished')),
  title       text,
  doc         jsonb not null,
  created_by  uuid references profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists page_revisions_slug on page_revisions (slug, created_at desc);
alter table page_revisions enable row level security;
drop policy if exists page_revisions_global on page_revisions;
create policy page_revisions_global on page_revisions
  for all using (is_global_admin()) with check (is_global_admin());

-- ------------------------------------------------------------------ templates

create table if not exists page_templates (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  kind        text not null check (kind in ('section', 'page')),
  doc         jsonb not null,
  created_by  uuid references profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
alter table page_templates enable row level security;
drop policy if exists page_templates_global on page_templates;
create policy page_templates_global on page_templates
  for all using (is_global_admin()) with check (is_global_admin());
