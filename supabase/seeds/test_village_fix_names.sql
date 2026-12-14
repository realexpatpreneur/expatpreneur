-- ExpatPreneurs Global: two corrections to the TEST Village for the videos.
-- The site adds "Village" after a Village's name, so the name is just
-- "TEST". And the TEST people have already said where they take part
-- (their Village and the Global Village), so the one-time question does
-- not cover their home page. Safe to run more than once.

update villages set name = 'TEST' where id = '7e570000-0000-4000-8000-0000000000a1';
update profiles set scope = 'both' where id::text like '7e570000-0000-4000-8000-0000000000%' and scope is null;

select name, (select count(*) from profiles where id::text like '7e570000-0000-4000-8000-0000000000%' and scope = 'both') as people_set
  from villages where id = '7e570000-0000-4000-8000-0000000000a1';
