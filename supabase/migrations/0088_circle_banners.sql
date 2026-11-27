-- Circle banners

-- A Circle gets a banner image, set by its admins when they create or
-- edit it, and shown across the top of the Circle's page and on its card
-- in the Village. A picture of the room, the city or the people, so a
-- Circle reads as a place rather than a name.

alter table circles add column if not exists cover_url text;

comment on column circles.cover_url is
  'The banner image across the top of the Circle page and on its card. '
  'Optional; a Circle without one shows its Village''s colours.';

-- circles carries column grants (0017 for visitors, 0067 for members),
-- so a new column is unreadable until it is granted. A banner is no
-- secret: visitors see it on the Village page too.
grant select (cover_url) on circles to anon, authenticated;

-- The admin screen reads Circles through circle_rooms, so the banner
-- joins it, added at the end as a replaced view requires.
create or replace view circle_rooms as
select c.id, c.village_id, c.name, c.capacity, c.status, c.whatsapp_url, c.cover_url
from circles c
where (c.id = my_circle() and is_paid())
   or is_admin(c.village_id);
