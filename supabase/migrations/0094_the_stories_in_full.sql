-- The stories in full
--
-- 0045 saved the three prototype articles with their one-line summary as
-- the body, so each page printed the same sentence twice and nothing
-- else. Kristiane's founder story is the one the homepage and footer
-- send people to. Each body below is the text from the prototype.
--
-- A body is only replaced while it still equals the summary, so an
-- article somebody has since written in the editor is left alone.
-- Lines starting "## " show as section headings.
--
-- The founder story is also attached to Kristiane's profile, so the page
-- shows who it is about.
--
-- Run in the Supabase SQL editor. Safe to run twice.

update articles
   set body = $story$Kristiane Charrier has lived in six countries: Cameroon, Brazil, the United States, France, Angola and the UAE. At every move she rebuilt her network almost from nothing, while also trying to build a business.

## Four problems that kept coming back

She noticed the same patterns wherever she went. Founders abroad were isolated from the people who would normally support them. Networking was either all pitching or drifted into flirting. International communities were often led by one nationality. And good businesses were held back by the one market their founder happened to live in.

## What Luanda taught her

In Angola she started ExpatPreneurs Luanda. When she moved on after ten months, the community slowly fell apart. The lesson shaped everything that followed: a local community creates belonging, but it needs a global structure to last and to open doors to other markets.

## Dubai and beyond

ExpatPreneurs Dubai was built with that lesson in mind, as the first Village of a global network. The aim is simple. A founder in Dubai who wants to test Lisbon should find people there who already know them through the network, instead of starting cold.$story$
 where slug = 'six-countries-one-lesson-local-belonging-needs-global-continuity'
   and body = standfirst;

update articles
   set about_id = (select id from profiles where lower(email) = 'kristianecharrierpro@gmail.com' limit 1)
 where slug = 'six-countries-one-lesson-local-belonging-needs-global-continuity'
   and about_id is null;

update articles
   set body = $story$Inês Carvalho moved from Rio to Lisbon for her partner and opened her first guesthouse eight months later. She did most of it alone.

## Starting without a network

Licences, suppliers and staff all took longer than planned because she did not know who to ask. Today she hosts Lisbon Village gatherings in her events space and answers the questions she once had.

## Her advice

Speak to three people who have done it before you sign anything, and budget twice the time you expect for licences.$story$
 where slug = 'opening-a-guesthouse-in-a-city-you-moved-to-for-love'
   and body = standfirst;

update articles
   set body = $story$Leila Haddad has helped more than a hundred founders set up in the Gulf. These are the questions she asks every one of them first.

## Where are your customers?

Your licence decides where you can sell. Choose it based on your customers, not only on cost.

## Do you need an office?

Some licences require one. Many founders pay for space they never use.

## Who opens your bank account?

Plan for this early. It is often the slowest step.$story$
 where slug = 'what-i-wish-i-knew-before-registering-a-company-in-dubai'
   and body = standfirst;

select slug,
       length(body) as body_length,
       (about_id is not null) as about_someone
  from articles
 where slug in (
   'six-countries-one-lesson-local-belonging-needs-global-continuity',
   'opening-a-guesthouse-in-a-city-you-moved-to-for-love',
   'what-i-wish-i-knew-before-registering-a-company-in-dubai'
 );
