-- The founder story gets its full address
--
-- "Six countries, one lesson: local belonging needs global continuity"
-- was saved in 0045 with its address cut at 60 characters, ending in
-- "global-contin". It now ends in "global-continuity". The old address
-- keeps working: the story page sends it on to the new one.
--
-- The footer link saved in 0092 and any builder page that points at the
-- story are moved with it.
--
-- Run in the Supabase SQL editor. Safe to run twice.

update articles
   set slug = 'six-countries-one-lesson-local-belonging-needs-global-continuity'
 where slug = 'six-countries-one-lesson-local-belonging-needs-global-contin'
   and not exists (
     select 1 from articles
      where slug = 'six-countries-one-lesson-local-belonging-needs-global-continuity'
   );

update menu_items
   set href = '/media/six-countries-one-lesson-local-belonging-needs-global-continuity'
 where href = '/media/six-countries-one-lesson-local-belonging-needs-global-contin';

update pages
   set blocks = replace(
         blocks::text,
         '/media/six-countries-one-lesson-local-belonging-needs-global-contin"',
         '/media/six-countries-one-lesson-local-belonging-needs-global-continuity"'
       )::jsonb
 where blocks::text like '%/media/six-countries-one-lesson-local-belonging-needs-global-contin"%';

select slug, title from articles
 where slug like 'six-countries-one-lesson%';
