-- Tester program, round 1: every main feature, at four levels (visitor,
-- member, Local Admin, Global Admin), in two parts (visual flow and
-- functionality). Every task is open to every tester; the level each one
-- needs is in its area and at the top of its instructions.
--
-- Safe to run again: a task whose title is already there is skipped.

insert into test_tasks (title, area, instructions, expected, start_path, priority, status, for_everyone, created_by)
select v.title, v.area, v.instructions, v.expected, v.start_path, v.priority, 'open', true,
       (select id from auth.users where email = 'realexpatpreneur@gmail.com' limit 1)
from (values

-- ============================================================ VISITOR · VISUAL FLOW

($t$Landing page on a computer$t$, $t$Visitor · Visual flow$t$,
$t$You need: no account. Sign out, or open a private window.

1. Open the home page on a computer, with the window full size.
2. Scroll slowly from the top to the footer.
3. Check every section: headings, text, photos, the Villages, events, businesses, stories and plans.
4. Note anything that looks broken, cramped, cut off, misaligned, blurry, or out of place with the rest.
5. Take a screenshot of each problem.$t$,
$t$Every section loads with its photos, the text is easy to read, nothing overlaps or is cut off, and the page looks finished and consistent from top to bottom.$t$,
'/', 'high'),

($t$Landing page on a phone$t$, $t$Visitor · Visual flow$t$,
$t$You need: no account, and a phone (or a browser window made narrow).

1. Open the home page on a phone.
2. Open and close the menu.
3. Scroll the whole page.
4. Try to drag the page sideways.
5. Rotate the phone once and look again.$t$,
$t$The menu opens and closes cleanly, every section fits the screen, the page never moves sideways, and text is readable without zooming.$t$,
'/', 'high'),

($t$Discover and How it works pages$t$, $t$Visitor · Visual flow$t$,
$t$You need: no account.

1. Open Discover, then How it works, from the site menu.
2. Read each page top to bottom on a computer, then on a phone.
3. Check the steps, the cards and the photos.$t$,
$t$Both pages read clearly, the steps are in order, cards line up, photos load, and nothing spills off the screen.$t$,
'/discover', 'normal'),

($t$Villages list and one Village page$t$, $t$Visitor · Visual flow$t$,
$t$You need: no account.

1. Open Villages.
2. Check each Village card: photo, name, status, counts.
3. Open the Dubai Village page and read it to the end.
4. Repeat on a phone.$t$,
$t$Every card has a photo or a drawn cover, the status is clear (open, launching, being explored), and the Village page shows its admins, Circles and events neatly.$t$,
'/villages', 'normal'),

($t$Events list and one event page$t$, $t$Visitor · Visual flow$t$,
$t$You need: no account.

1. Open Events.
2. Check the list: dates, places, covers.
3. Open one event and look at the date, time, map, register button and calendar links.
4. Repeat on a phone.$t$,
$t$Dates and times are clear, the map shows the place, the register button is obvious, and the page fits a phone.$t$,
'/events', 'normal'),

($t$Businesses, Learning, Media and Watch and Listen pages$t$, $t$Visitor · Visual flow$t$,
$t$You need: no account.

1. Open Businesses, Learning, Media and Watch and Listen from the site menu.
2. On each, open one item (a business, a course, a story, an episode).
3. Check covers, text, prices and buttons, on a computer and a phone.$t$,
$t$Every list and detail page loads with its pictures, prices are clear on courses, stories read well, and episodes play or say where to watch.$t$,
'/businesses', 'normal'),

($t$Footer, legal pages and the look of small pages$t$, $t$Visitor · Visual flow$t$,
$t$You need: no account.

1. Scroll to the footer of the home page.
2. Open Privacy, Terms and Cookies.
3. Open Contact, Apply and Log in.
4. Check that these smaller pages look as finished as the home page.$t$,
$t$Legal pages are readable with clear headings, and Contact, Apply and Log in match the rest of the site.$t$,
'/legal/privacy', 'low'),

-- ============================================================ VISITOR · FUNCTIONALITY

($t$Apply for an invitation$t$, $t$Visitor · Functionality$t$,
$t$You need: no account, and an email address you can open. Start the name with TEST so it is easy to find.

1. Open Apply and go through all four steps.
2. Try to move on with a required field empty, and note what happens.
3. Pick a Village, fill in the business step, and review.
4. Send the application.
5. Check your email for a confirmation.$t$,
$t$Empty required fields are pointed out clearly, each step keeps what you typed, the application is sent, and you see a confirmation (and an email, if emails are switched on).$t$,
'/apply', 'high'),

($t$Check where an application stands$t$, $t$Visitor · Functionality$t$,
$t$You need: the email you applied with in the task above.

1. Open the application status page.
2. Enter the email you applied with.
3. Then try an email that never applied.$t$,
$t$Your own application shows its current state. An unknown email gets a clear, polite answer that gives nothing away.$t$,
'/apply/status', 'normal'),

($t$Log in, wrong password and forgotten password$t$, $t$Visitor · Functionality$t$,
$t$You need: a member account.

1. Open Log in and enter a wrong password.
2. Then log in correctly.
3. Log out, then use Forgotten password and follow the email.
4. Log in with the new password.$t$,
$t$A wrong password gives a clear message, a correct one lands you on your home page, and the reset email arrives and works.$t$,
'/login', 'high'),

($t$Members-only pages send a visitor to log in$t$, $t$Visitor · Functionality$t$,
$t$You need: no account. Sign out first.

1. Type these addresses straight into the browser: /home, /messages, /my-village, /admin, /global.
2. Note where each one takes you.$t$,
$t$Each one sends you to Log in, and after logging in you land on the page you asked for (if your account is allowed there).$t$,
'/home', 'high'),

($t$Every menu and footer link works$t$, $t$Visitor · Functionality$t$,
$t$You need: no account.

1. Click every link in the top menu and the footer, one by one.
2. Note any link that opens an empty page, an error, or the wrong page.$t$,
$t$Every link opens the page its name promises.$t$,
'/', 'normal'),

($t$Suggest a city for a new Village$t$, $t$Visitor · Functionality$t$,
$t$You need: no account. Use a city name starting with TEST.

1. Open Suggest a city.
2. Send the form once with a field empty, then fill it in properly and send.$t$,
$t$Missing fields are pointed out, and a sent suggestion shows a thank-you.$t$,
'/villages/suggest', 'low'),

($t$Send a message through Contact$t$, $t$Visitor · Functionality$t$,
$t$You need: no account. Start your message with TEST.

1. Open Contact.
2. Send one general enquiry and one partnership enquiry.$t$,
$t$Each sends with a clear confirmation. The Global team sees both under Requests.$t$,
'/contact', 'low'),

($t$Register for a public event as a guest$t$, $t$Visitor · Functionality$t$,
$t$You need: no account. Use a name starting with TEST.

1. Open Events and choose a public, free event.
2. Register with your name and email.
3. Use the add-to-calendar link.
4. Try to register again with the same email.$t$,
$t$You get a confirmation, the calendar link adds the event, and registering twice is handled without a duplicate place.$t$,
'/events', 'high'),

($t$Contact a business from its public page$t$, $t$Visitor · Functionality$t$,
$t$You need: no account. Start your message with TEST.

1. Open Businesses and pick one.
2. Send a message through its contact form.$t$,
$t$The form sends with a confirmation, and the owner gets the message by email (when emails are on).$t$,
'/businesses', 'low'),

($t$Sign up for the newsletter$t$, $t$Visitor · Functionality$t$,
$t$You need: no account, and an email address you can open.

1. Open Media and find the newsletter sign-up.
2. Sign up, then try the same email again.$t$,
$t$The first sign-up is confirmed, and the second is handled politely without an error.$t$,
'/media', 'low'),

-- ============================================================ MEMBER · VISUAL FLOW

($t$Home feed on a computer and a phone$t$, $t$Member · Visual flow$t$,
$t$You need: a member account.

1. Log in and look at your home page on a computer.
2. Check the greeting, the first-step cards (if shown), the post box, new members, Asks and Offers, and what is coming up.
3. Repeat on a phone, including the bottom tabs and the round plus button.$t$,
$t$Everything is tidy and readable, cards line up, nothing overlaps the bottom tabs on a phone, and the page feels finished.$t$,
'/home', 'high'),

($t$Sidebar, sections and the top bar$t$, $t$Member · Visual flow$t$,
$t$You need: a member account, on a computer.

1. Look at the left sidebar. Closed sections should show how many pages they hold and an arrow.
2. Open and close each section.
3. Collapse the sidebar with the button at the top, then bring it back.
4. Press the / key and check the search bar takes your typing.$t$,
$t$It is obvious which sections hold more pages, opening and closing is smooth, and the search bar works from the keyboard.$t$,
'/home', 'normal'),

($t$For you, all three tabs$t$, $t$Member · Visual flow$t$,
$t$You need: a member account.

1. Open For you.
2. Look at People, Openings and How it works.
3. Repeat on a phone.$t$,
$t$Each tab looks designed rather than empty: people as cards with reasons, openings as a board, and the explanation in three steps.$t$,
'/for-you', 'normal'),

($t$Messages on a computer and a phone$t$, $t$Member · Visual flow$t$,
$t$You need: a member account with at least one conversation.

1. Open Messages on a computer: conversations on the left, the chat on the right.
2. Open a conversation and scroll through it.
3. On a phone, open a conversation and use the back arrow.$t$,
$t$It looks and feels like a modern chat app: bubbles grouped by person, day separators, the box docked at the bottom, and the person's name on the profile button.$t$,
'/messages', 'high'),

($t$Your Village pages$t$, $t$Member · Visual flow$t$,
$t$You need: a member account.

1. Open each page under Your Village: Ask and Offer, Members, Circles, Announcements, Events, Resources.
2. Check each on a computer and a phone.$t$,
$t$Each page is clear, lists line up, and empty pages say so in a friendly way.$t$,
'/my-village', 'normal'),

($t$Work and Media pages$t$, $t$Member · Visual flow$t$,
$t$You need: a member account.

1. Open Businesses, Jobs and freelance, Learning and Explore markets.
2. Open Stories, Watch and Listen and Photographs.
3. Open one item in each and check the detail page.$t$,
$t$Every page has a clear heading, pictures load, and detail pages look finished.$t$,
'/businesses', 'normal'),

($t$Settings and your own profile$t$, $t$Member · Visual flow$t$,
$t$You need: a member account.

1. Open Settings and go through every tab: Account, Profile, Membership, Notifications, Privacy.
2. Open My profile and Edit profile.$t$,
$t$Tabs switch cleanly, forms line up, and your profile looks the way other members would see it.$t$,
'/settings', 'normal'),

-- ============================================================ MEMBER · FUNCTIONALITY

($t$First steps on Home: where you take part, and your introduction$t$, $t$Member · Functionality$t$,
$t$You need: a newly approved member account that has not done these yet.

1. On Home, choose where you take part (your city, your city and Global, or Global only) and Save.
2. In Say hello, press Edit first, change the text, and post it.
3. Check Ask and Offer for your introduction.
4. Change where you take part later in Settings, Membership.$t$,
$t$Saving the choice removes that card, your introduction appears in your Village, and the choice can be changed in Settings.$t$,
'/home', 'high'),

($t$Edit your profile and photo$t$, $t$Member · Functionality$t$,
$t$You need: a member account.

1. Open Edit profile and change your headline, business, industry and what you can help with.
2. Upload a new profile photo, then replace it.
3. Save, and look at My profile.$t$,
$t$Every change shows on your profile straight away, and the new photo appears in the sidebar and on your profile.$t$,
'/me/edit', 'high'),

($t$Post an Ask, then an Offer$t$, $t$Member · Functionality$t$,
$t$You need: a member account. Start titles with TEST.

1. Press Post an Ask or Offer.
2. Post an Ask with a topic, for your Village only.
3. Post an Offer for every Village.
4. Find both in Ask and Offer.$t$,
$t$The preview matches what is typed, both posts appear with the right label and reach, and the topic shows.$t$,
'/village/new', 'high'),

($t$Reply to an Ask, put people in touch, and mark it sorted$t$, $t$Member · Functionality$t$,
$t$You need: two member accounts in the same Village.

1. From the first account, reply to the second account's Ask and tick up to three people to put in touch.
2. From the second account, read the reply, then mark the Ask sorted and say who helped.$t$,
$t$The reply shows, the people named are notified, and a sorted Ask is clearly marked as sorted.$t$,
'/my-village', 'normal'),

($t$Send a message and get alerted$t$, $t$Member · Functionality$t$,
$t$You need: two member accounts, ideally on two devices.

1. Turn on message alerts on both (Messages shows a Turn on bar, or Settings, Notifications).
2. From one account, send a message to the other.
3. On the other: with the app open, listen for the tone and look for the pop-up. With the tab in the background, look for a device notification. With the app closed, check again.
4. Press Enter to send a reply; use Shift and Enter for a new line.$t$,
$t$The message arrives without reloading, the tone plays, the pop-up and device notification both open the right chat, and Seen appears once it is read.$t$,
'/messages', 'high'),

($t$Message alerts on an iPhone$t$, $t$Member · Functionality$t$,
$t$You need: a member account and an iPhone.

1. Open the site in Safari and follow the hint to add it to the Home Screen.
2. Open it from the Home Screen icon and turn alerts on.
3. Have someone send you a message while the app is closed.$t$,
$t$After adding to the Home Screen, alerts can be turned on and a message arrives as a notification.$t$,
'/messages', 'normal'),

($t$Notifications bell$t$, $t$Member · Functionality$t$,
$t$You need: a member account that has had some activity (a reply, a message).

1. Look for the dot on the bell.
2. Open Notifications and click one.$t$,
$t$The dot shows when something is unread, each notification opens the right page, and read ones stop showing as new.$t$,
'/notifications', 'normal'),

($t$Directory and search$t$, $t$Member · Functionality$t$,
$t$You need: a member account.

1. Open Directory and switch between your Village and the whole network.
2. Search for a member by name, then for a business, an event and a job using the top search bar.$t$,
$t$Members appear as expected, search finds people and things by name, and each result opens the right page.$t$,
'/directory', 'normal'),

($t$Register for a members event, cancel, and the waiting list$t$, $t$Member · Functionality$t$,
$t$You need: a member account, and an event for members (ask a Local Admin to set a small capacity for the waiting list part).

1. Register for the event.
2. Cancel your place.
3. On a full event, join the waiting list.
4. Subscribe to your calendar feed from the Events page.$t$,
$t$Registering and cancelling update the page straight away, a full event offers the waiting list, and the calendar feed adds your events to your calendar.$t$,
'/events', 'high'),

($t$Join a live room$t$, $t$Member · Functionality$t$,
$t$You need: a member account, and a live session that a Local Admin is running.

1. Open Live rooms and find the session.
2. Knock at the door if there is a lobby, and wait to be let in.
3. Turn your camera and microphone on and off, use the chat, raise a hand, and ask a question.
4. Leave.$t$,
$t$You are let in by the host, sound and video work, chat and questions reach the host, and leaving works cleanly.$t$,
'/live', 'normal'),

($t$Join and leave an Industry Group$t$, $t$Member · Functionality$t$,
$t$You need: a member account with Village Membership.

1. Open Industry Groups and join one.
2. Open its page and look for yourself among the members.
3. Leave it.$t$,
$t$Joining and leaving work at once and the members list agrees.$t$,
'/groups', 'low'),

($t$Propose a Pod, then join one$t$, $t$Member · Functionality$t$,
$t$You need: a member account. Start the Pod name with TEST.

1. Propose a Pod with a purpose and how often it meets.
2. Check it waits for the Global team.
3. Join a Pod that is forming.$t$,
$t$The proposal is received and waits for approval, and joining a forming Pod takes a seat.$t$,
'/pods/propose', 'low'),

($t$List your business$t$, $t$Member · Functionality$t$,
$t$You need: a member account. Start the business name with TEST.

1. Open Add your business and fill it in, with a photo.
2. Save, open the listing, then edit it.
3. Switch Show it on the public site on, then check the public Businesses page while signed out.$t$,
$t$The listing shows with its photo and details, edits save, and the public switch controls whether visitors see it.$t$,
'/businesses/new', 'normal'),

($t$Post a job and close it$t$, $t$Member · Functionality$t$,
$t$You need: a member account. Start the title with TEST.

1. Post a job tied to your business, for your Village only.
2. Find it in Jobs and freelance.
3. Close it.$t$,
$t$The job appears with the right details and disappears from the open list once closed.$t$,
'/jobs/new', 'low'),

($t$Market pathways and market questions$t$, $t$Member · Functionality$t$,
$t$You need: a member account.

1. Open Explore markets, follow a pathway and tick off a step.
2. Ask a question about a market (start it with TEST), then close it.$t$,
$t$Ticked steps are remembered, and a market question can be posted, answered and closed.$t$,
'/markets', 'low'),

($t$Take a free course to the end$t$, $t$Member · Functionality$t$,
$t$You need: a member account, and a free course.

1. Enrol in the course.
2. Open lessons, watch a video, open a PDF, and mark lessons done.
3. Take the quiz if there is one.
4. Leave a review and open your certificate.$t$,
$t$Progress is saved, the quiz marks your answers, and a certificate is issued with a code that opens a check page.$t$,
'/learning', 'normal'),

($t$Suggest a resource and a story$t$, $t$Member · Functionality$t$,
$t$You need: a member account. Start titles with TEST.

1. In Resources, suggest a resource.
2. In Stories, suggest a story.$t$,
$t$Both are received; the resource waits for the Local Admins before others see it.$t$,
'/library', 'low'),

($t$Put up a photograph$t$, $t$Member · Functionality$t$,
$t$You need: a member account, and a photo from a real gathering.

1. Open Photographs and add a photo.
2. Switch between My Village and Everywhere.$t$,
$t$The photo uploads and appears in the right place.$t$,
'/photos', 'low'),

($t$Privacy switches do what they say$t$, $t$Member · Functionality$t$,
$t$You need: a member account, and a second person in another Village if possible.

1. In Settings, Privacy, turn off Show my public profile, then check the public Members page while signed out.
2. Turn off being found by other Villages, and ask the second person to look for you.
3. Turn both back on.$t$,
$t$Turning a switch off hides you in that place, and turning it back on shows you again.$t$,
'/settings', 'normal'),

($t$Report a post or a person$t$, $t$Member · Functionality$t$,
$t$You need: a member account. Write TEST in the report.

1. Open someone's profile or an Ask and use Report.
2. Send the report.$t$,
$t$The report sends privately with a confirmation, and the Local Admins can see it under Reports.$t$,
'/my-village', 'low'),

($t$Ask to move to another Village$t$, $t$Member · Functionality$t$,
$t$You need: a member account. Tell the Local Admins first that this is a test.

1. In Settings, Membership, request a transfer to another Village.
2. Check what the page says after.$t$,
$t$The request is received and both Villages' admins see it under Moves.$t$,
'/settings', 'low'),

-- ============================================================ LOCAL ADMIN · VISUAL FLOW

($t$Admin overview and sidebar$t$, $t$Local Admin · Visual flow$t$,
$t$You need: a Local Admin account.

1. Open the Local Admin workspace and read the overview.
2. Open every page in the sidebar once.
3. Repeat the overview on a phone.$t$,
$t$Every page opens, looks designed and consistent, and the overview's to-do list makes sense.$t$,
'/admin', 'high'),

($t$Members list and one member's page$t$, $t$Local Admin · Visual flow$t$,
$t$You need: a Local Admin account.

1. Open Members and use each filter.
2. Open one member and check the top card, the open or closed band, contact, About them, and the membership form.$t$,
$t$The page shows the member's status, Circle, plan and roles plainly, and only lists what they filled in.$t$,
'/admin/members', 'normal'),

($t$Event pages for admins$t$, $t$Local Admin · Visual flow$t$,
$t$You need: a Local Admin account.

1. Open Events, then New event, and step through all six tabs without saving.
2. Open an existing event's admin page.$t$,
$t$The form moves through clear tabbed steps, rows line up, and the event page shows the counts and actions clearly.$t$,
'/admin/events', 'normal'),

($t$Insight and Village settings pages$t$, $t$Local Admin · Visual flow$t$,
$t$You need: a Local Admin account.

1. Open Insight and read each figure.
2. Open Village settings.$t$,
$t$Figures are labelled in plain words and the settings page is tidy.$t$,
'/admin/insight', 'low'),

-- ============================================================ LOCAL ADMIN · FUNCTIONALITY

($t$Review invitation requests$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account, and the TEST applications sent by visitor testers.

1. Open Invitation requests and read a TEST application.
2. Approve one, put one on the waiting list, and decline one.
3. Check what the applicant is told for each.$t$,
$t$Each decision is saved and recorded, the applicant is told the decision (never the reason), and the approved person gets a link to join.$t$,
'/admin/applications', 'high'),

($t$Approved applicant finishes joining$t$, $t$Local Admin · Functionality$t$,
$t$You need: the email of a TEST applicant you approved.

1. Open the invitation email and follow the link.
2. Set a password and fill in the welcome profile.
3. Check the new member's page in Members: status, Circle, and a WhatsApp task.$t$,
$t$The person becomes an active member, is placed in a Circle with room, and a WhatsApp task appears.$t$,
'/admin/members', 'high'),

($t$Change a member's Circle, status and plan$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account and a TEST member.

1. Open the member's page.
2. Move them to another Circle and save.
3. Give a complimentary membership with a reason, and save.
4. Check WhatsApp sync for the matching task.$t$,
$t$Changes save with a confirmation, the open or closed band updates, and a WhatsApp task is raised for the move.$t$,
'/admin/members', 'normal'),

($t$Create and edit a Circle$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account. Start the Circle name with TEST.

1. Open Circles and create a Circle with a WhatsApp link.
2. Edit its name.$t$,
$t$The Circle appears with 50 places and the edit saves.$t$,
'/admin/circles', 'normal'),

($t$Create an event through all six steps$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account. Start the title with TEST.

1. Open New event.
2. Try to save with the title empty and note where it takes you.
3. Fill in every step: date and time, place with address, who it is for, tickets with capacity, and reminders.
4. Make it repeat weekly for three dates.
5. Save and open it.$t$,
$t$A missing field opens the right step, the event saves, three dated events are created, and the public or member page shows what you set.$t$,
'/admin/events/new', 'high'),

($t$Run an event: approve, check in, message, invite, call off$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account, a TEST event with approval on, and a member tester registered for it.

1. Approve the member's registration.
2. Check them in.
3. Write to all guests.
4. Invite someone by email.
5. Call the event off.$t$,
$t$Counts update after each step, guests receive the message, and calling it off tells everyone.$t$,
'/admin/events', 'high'),

($t$Schedule and host a live room$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account and one member tester to join. Start the title with TEST.

1. Schedule a session through the three tabbed steps, with a lobby.
2. Open the room, let the member in from the lobby, and make them co-host.
3. Open breakout tables, then close them.
4. Answer a question, then end the session.$t$,
$t$The room opens on time, the lobby works, roles change, tables open and close, and ending closes it for everyone.$t$,
'/admin/live/new', 'normal'),

($t$Send a Village announcement$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account. Start the title with TEST.

1. Send an announcement.
2. Try to send a second one the same week.$t$,
$t$The first goes to the whole Village; the second is refused with a clear reason (one a week).$t$,
'/admin/announcements', 'normal'),

($t$Add someone with a personal link$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account and an email address you can open. Use a name starting with TEST.

1. Open Add someone and add a person.
2. Open the link that is sent and follow it through.$t$,
$t$The link arrives, opens a welcome for that person, and they join without a separate application.$t$,
'/admin/re-enrolment', 'normal'),

($t$WhatsApp sync, Moves and Member care$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account.

1. Open WhatsApp sync and tick off a task.
2. Open Moves and look at any request.
3. Open Member care and read each list.$t$,
$t$Ticked tasks leave the list, moves show both Villages, and Member care lists make sense.$t$,
'/admin/whatsapp', 'low'),

($t$Suggest a leader to the Global team$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account. Write TEST in the reason.

1. Open Leadership and suggest a member for a role with a reason.$t$,
$t$The suggestion is saved and the Global team can see it.$t$,
'/admin/leadership', 'low'),

($t$Approve a resource and handle a report$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account, and the TEST resource and report sent by member testers.

1. In Resources, approve the suggested resource.
2. In Reports, handle the TEST report.
3. Read the Suggestion box.$t$,
$t$The resource becomes visible to members, the report is marked handled, and suggestions are readable.$t$,
'/admin/resources', 'normal'),

($t$Propose a partnered event$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account. Start the title with TEST.

1. Open Partnered events and propose one.$t$,
$t$The proposal waits for the Global team, and nothing is promised to the partner yet.$t$,
'/admin/partners', 'low'),

($t$Change Village settings$t$, $t$Local Admin · Functionality$t$,
$t$You need: a Local Admin account. Tell the Global team first.

1. Open Village settings and change one small detail, then change it back.$t$,
$t$The change saves and shows on the public Village page, then reverts cleanly.$t$,
'/admin/settings', 'low'),

-- ============================================================ GLOBAL ADMIN · VISUAL FLOW

($t$Global overview and sidebar$t$, $t$Global Admin · Visual flow$t$,
$t$You need: a Global Admin account.

1. Open the Global workspace and read the overview.
2. Open every page in the sidebar once, including the closed sections.
3. Check the overview on a phone, with its bottom tabs.$t$,
$t$Every page opens inside the Global workspace without jumping to Local Admin, and each looks designed and consistent.$t$,
'/global', 'high'),

($t$Content pages: page builder, wording and menus$t$, $t$Global Admin · Visual flow$t$,
$t$You need: a Global Admin account.

1. Open Pages, Wording and Menus and look around without saving.$t$,
$t$The tools are clear to read and it is obvious what each one changes.$t$,
'/global/content', 'normal'),

($t$Analytics, Network intelligence and Audit log$t$, $t$Global Admin · Visual flow$t$,
$t$You need: a Global Admin account.

1. Open each of the three and read them.$t$,
$t$Figures are labelled, Villages compare side by side, and the audit log reads in plain words with no database codes.$t$,
'/global/reporting', 'normal'),

-- ============================================================ GLOBAL ADMIN · FUNCTIONALITY

($t$Give and end roles$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account and a TEST member.

1. In Members and roles, open the member and give them the Educator role, then Tester.
2. Ask them to check their workspace switcher and sidebar.
3. End both roles.
4. Check Permissions and the Audit log.$t$,
$t$Roles appear on the member's page and open the right workspace or link, ending them removes access, and each step is in the audit log.$t$,
'/global/members', 'high'),

($t$Create a Village and change its status$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account. Start the Village name with TEST.

1. Create a Village as being explored.
2. Check the public Villages page.
3. Change it to launching, then archive it.$t$,
$t$Each status shows correctly on the public page, and archiving removes it from view.$t$,
'/global/villages', 'normal'),

($t$Groups and Pods$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account, and the TEST Pod proposed by a member tester.

1. Create an Industry Group (TEST name).
2. Approve the TEST Pod proposal.
3. Check that the proposer now leads the Pod.$t$,
$t$The group appears for members, and the Pod is approved with its proposer as lead.$t$,
'/global/groups', 'normal'),

($t$Requests, moderation and suggestions$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account, and the TEST contact messages and reports from other testers.

1. Open Requests and handle the TEST contact messages.
2. Open Moderation and read the handled reports.
3. Open Suggestions.$t$,
$t$Every TEST item from other testers is there, and handling it updates its state.$t$,
'/global/requests', 'normal'),

($t$Edit wording and a menu, and see it on the site$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account.

1. In Wording, change one heading on a public page.
2. In Menus, rename one footer link.
3. Check both on the public site while signed out.
4. Put both back.$t$,
$t$Changes show on the public site within a minute and revert cleanly.$t$,
'/global/wording', 'normal'),

($t$Build a page in the page builder$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account. Work on a page that is not live, or set it back afterwards.

1. Open Pages, add blocks (a hero, steps, a list of events), reorder them, and preview.
2. Do not publish over the live home page.$t$,
$t$Blocks add, reorder and preview correctly.$t$,
'/global/content', 'low'),

($t$Write and publish an article$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account. Start the title with TEST.

1. Write an article with a cover and two section headings, about a member.
2. Publish it for members only, then make it public.
3. Retire it.$t$,
$t$It appears to members first, then to visitors, and disappears when retired.$t$,
'/global/media', 'normal'),

($t$Add an episode to Watch and Listen$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account and a YouTube link. Start the title with TEST.

1. Add a video to a show.
2. Open it as a member and check it plays inside the page.
3. Remove it.$t$,
$t$The episode appears in the show with its number and plays in the page.$t$,
'/admin/media', 'normal'),

($t$Photos and consent$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account.

1. Open Photos and consent and check each photo has a consent record and review date.
2. Add or change one record.$t$,
$t$Consent records save and review dates are shown.$t$,
'/global/photos', 'low'),

($t$Edit an email template$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account.

1. Open Emails and change one line in the application received email.
2. Send a TEST application and check the email.
3. Put the line back.$t$,
$t$The edited line appears in the email that is sent (when emails are on).$t$,
'/global/emails', 'normal'),

($t$Approve a course from an educator$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account, and a tester with the Educator role who has written a TEST course.

1. Open Educators and courses.
2. Refuse the course with a note, then approve it after the educator changes it.$t$,
$t$The educator sees the note, the course goes live only after approval, and members can then find it.$t$,
'/global/learning', 'normal'),

($t$Partnered events and market pathways$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account, and the TEST partnered event from a Local Admin tester.

1. Approve the TEST partnered event with a condition.
2. Write a short TEST market pathway with two steps, then remove it.$t$,
$t$The Local Admin sees the decision and condition, and the pathway appears for members while it exists.$t$,
'/global/partners', 'low'),

($t$City suggestions and nationality limits$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account.

1. Open City suggestions and find the TEST city from the visitor tester.
2. Open Nationality limits and read the current settings without changing them.$t$,
$t$The suggestion is listed with its count, and the limits page is clear.$t$,
'/global/cities', 'low'),

($t$Every decision shows in the audit log$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account, after the other Global and Local Admin tasks are done.

1. Open the Audit log and use the filters.
2. Find the approvals, roles, event changes and test reviews from this round.$t$,
$t$Each decision is there with who made it, when, and what it was about, in plain words.$t$,
'/global/audit', 'normal'),

($t$The tester program itself$t$, $t$Global Admin · Functionality$t$,
$t$You need: a Global Admin account and one tester.

1. Write a TEST task for chosen testers only, and check only they see it.
2. Review a report: ask for more with a note, then accept it after the tester sends it again.
3. End a tester's role and check Testing disappears from their menu.$t$,
$t$Only chosen testers see the task, the tester is told each decision, and ending the role removes their access.$t$,
'/global/testing', 'normal')

) as v(title, area, instructions, expected, start_path, priority)
where not exists (select 1 from test_tasks t where t.title = v.title);
