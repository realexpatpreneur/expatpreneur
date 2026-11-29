-- Footer links that go where they say
--
-- The footer menus saved in 0053 sent four links to a general page:
-- "Founder story" to the Media page rather than the story, "Videos" and
-- "Podcasts" both to Watch and Listen unfiltered, and "Partnerships" and
-- "Press" to the general contact form. Each now goes to its own page.
--
-- Only rows still holding the original link are changed, so anything the
-- Global team has already edited in the menu editor is left alone.
--
-- Run in the Supabase SQL editor. Safe to run twice.

update menu_items
   set href = '/media/six-countries-one-lesson-local-belonging-needs-global-contin'
 where menu = 'footer_stories' and label = 'Founder story' and href = '/media';

update menu_items
   set href = '/watch?show=video'
 where menu = 'footer_stories' and label = 'Videos' and href = '/watch';

update menu_items
   set href = '/watch?show=episode'
 where menu = 'footer_stories' and label = 'Podcasts' and href = '/watch';

update menu_items
   set href = '/contact?kind=partnership'
 where menu = 'footer_company' and label = 'Partnerships' and href = '/contact';

update menu_items
   set href = '/contact?kind=press'
 where menu = 'footer_company' and label = 'Press' and href = '/contact';

select menu, label, href
  from menu_items
 where menu in ('footer_stories', 'footer_company')
 order by menu, position;
