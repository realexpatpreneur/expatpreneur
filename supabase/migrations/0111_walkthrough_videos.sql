-- Walkthrough videos for testers.
--
-- Each video is pinned to the top of its level's section on the Testing
-- page (Member, Local Admin, Educator, Pods and Groups, Global Admin).
-- The Global team adds and removes them from the Tasks tab of Testing.
-- The files are private: a tester only reaches one through a link that
-- the page signs for a few hours.

create table if not exists walkthrough_videos (
  id uuid primary key default gen_random_uuid(),
  level text not null check (level in ('Visitor', 'Member', 'Local Admin', 'Educator', 'Pods and Groups', 'Global Admin')),
  title text not null check (length(trim(title)) > 2),
  minutes int check (minutes is null or minutes between 1 and 600),
  video_path text not null,
  captions_path text,
  position int not null default 0,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists walkthrough_videos_level on walkthrough_videos (level, position, created_at);

alter table walkthrough_videos enable row level security;

drop policy if exists walkthrough_videos_read on walkthrough_videos;
create policy walkthrough_videos_read on walkthrough_videos for select
  using (is_tester() or is_global_admin());

drop policy if exists walkthrough_videos_write on walkthrough_videos;
create policy walkthrough_videos_write on walkthrough_videos for all
  using (is_global_admin())
  with check (is_global_admin());

grant select, insert, update, delete on walkthrough_videos to authenticated;

-- ------------------------------------------------------------ the files

-- Private. Up to 200 megabytes each, which the project's own upload limit
-- may lower. Videos as MP4, captions as WebVTT.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('walkthroughs', 'walkthroughs', false, 209715200, array['video/mp4', 'text/vtt'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "the Global team uploads walkthroughs" on storage.objects;
create policy "the Global team uploads walkthroughs" on storage.objects
  for insert with check (bucket_id = 'walkthroughs' and is_global_admin());

drop policy if exists "the Global team replaces walkthroughs" on storage.objects;
create policy "the Global team replaces walkthroughs" on storage.objects
  for update using (bucket_id = 'walkthroughs' and is_global_admin());

drop policy if exists "the Global team removes walkthroughs" on storage.objects;
create policy "the Global team removes walkthroughs" on storage.objects
  for delete using (bucket_id = 'walkthroughs' and is_global_admin());

drop policy if exists "testers watch walkthroughs" on storage.objects;
create policy "testers watch walkthroughs" on storage.objects
  for select using (bucket_id = 'walkthroughs' and (is_tester() or is_global_admin()));

comment on table walkthrough_videos is
  'Walkthrough videos pinned to the top of each level on the Testing page. Added by the Global team.';
