-- An educator's own signature on the certificates of their courses
--
-- An educator may upload an image of their signature. Certificates for
-- their courses then carry it; without one, the certificate draws the
-- signature from their name as before.
--
-- The image is kept in a private bucket. Nobody can open it from storage
-- directly: the site hands it out only as part of a real certificate, or
-- to the educator themselves. A signature is not something to leave lying
-- at a public address.
--
-- Run in the Supabase SQL editor. Safe to run twice.

alter table educator_profiles add column if not exists signature_path text;

comment on column educator_profiles.signature_path is
  'Where the educator''s signature image is kept in the private signatures '
  'bucket, filed under their own id. Null means the certificate draws one.';

-- ------------------------------------------------------------ the bucket

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('signatures', 'signatures', false, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Each educator files under their own id and may only touch that folder.
drop policy if exists "educators upload their signature" on storage.objects;
create policy "educators upload their signature" on storage.objects
  for insert with check (
    bucket_id = 'signatures' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "educators see their signature" on storage.objects;
create policy "educators see their signature" on storage.objects
  for select using (
    bucket_id = 'signatures' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "educators replace their signature" on storage.objects;
create policy "educators replace their signature" on storage.objects
  for update using (
    bucket_id = 'signatures' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "educators remove their signature" on storage.objects;
create policy "educators remove their signature" on storage.objects
  for delete using (
    bucket_id = 'signatures' and (storage.foldername(name))[1] = auth.uid()::text
  );

-- --------------------------------------------- the certificate knows of it
-- The lookup now also says where the educator's signature is kept, so the
-- certificate can show it. Its columns change, so it is made again.

drop function if exists certificate_lookup(text);
create function certificate_lookup(p_code text)
returns table (learner text, course text, slug text, educator text, issued_at timestamptz, signature_path text)
language sql stable security definer set search_path = public as $$
  select p.full_name, c.title, c.slug, e.full_name, cc.issued_at, ep.signature_path
    from course_certificates cc
    join courses c on c.id = cc.course_id
    join profiles p on p.id = cc.profile_id
    left join profiles e on e.id = c.educator_id
    left join educator_profiles ep on ep.profile_id = c.educator_id
   where cc.code = upper(btrim(p_code))
$$;
grant execute on function certificate_lookup(text) to anon, authenticated;

-- ------------------------------------------------------------- the check
select
  exists (select 1 from information_schema.columns
           where table_name = 'educator_profiles' and column_name = 'signature_path') as column_added,
  exists (select 1 from storage.buckets where id = 'signatures' and not public) as private_bucket_ready,
  (select count(*) from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname like 'educators % signature') as storage_rules,
  exists (select 1 from information_schema.routines
           where routine_name = 'certificate_lookup') as lookup_ready;
