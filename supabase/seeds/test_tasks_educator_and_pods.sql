-- Tester program: tasks for the Educator and Pods and Groups levels.
-- Testers now see only the tasks for what they test (0109), so these two
-- spaces get tasks of their own: four for the Educator workspace, six
-- for Pods and Groups. Every tester also tests the Visitor and Member
-- tasks (0110).
-- "Lead a Pod: accept, decline and look after members" moves here from
-- Member, with its report kept.
--
-- Existing tasks are updated in place (their reports are kept); tasks that
-- are not there yet are added. Safe to run more than once, including
-- after the earlier version of this file. Run after 0110.

with v(old_title, title, area, instructions, expected, start_path, priority) as (values
($t$Start here: how the Educator workspace is laid out$t$, $t$Start here: how the Educator workspace is laid out$t$, $t$Educator · Visual flow$t$, $t$Who you need to be
Educator

Before you start
Your account must hold the Educator role (the Global team gives it under Members and roles). A Local Admin tester asks the Global team for it before starting.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Educator". On a phone: tap "More", then "Your teaching".

What to do
1. Read the sidebar. Under "Educator": Overview, Learners, Sales, Payouts and Educator profile.
2. Open "Overview". It is called "Your teaching" and shows your courses, with "New course" at the top right.
3. Open each of the other pages in turn.
4. To go back to the member side, use the same "ExpatPreneurs" box and choose "Member space".
5. On a phone, the bottom bar shows "Overview", "Learners", "Sales" and "More".

What to look at
- That every page opens and says what it is for.
- That switching between "Educator" and "Member space" works both ways.
- Whether "New course" is there. If you see a yellow note saying courses are written by Educators, your account does not hold the role yet: send the task back as "Blocked".

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$You can switch into the Educator workspace and open every page in it.$t$, '/educator', 'high'),
($t$Educator pages on a computer and a phone$t$, $t$Educator pages on a computer and a phone$t$, $t$Educator · Visual flow$t$, $t$Who you need to be
Educator

Before you start
Your account must hold the Educator role (the Global team gives it under Members and roles). A Local Admin tester asks the Global team for it before starting.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Educator". On a phone: tap "More", then "Your teaching".

What to do
1. On a computer, open Overview, Learners, Sales, Payouts and Educator profile.
2. Open one of your TEST courses and click through its tabs: Overview, Curriculum, Details, Price and access, and Learners.
3. Do the same on a phone.

What to look at
- Text that is cut off, overlapping, too small to read, or running off the screen.
- Pictures that do not load, look stretched or blurry, or leave grey boxes.
- Buttons, cards and boxes that do not line up with each other.
- Spacing that looks cramped in one place and empty in another.
- Anything that looks different in style from the rest of the site (fonts, colours, corners).
- On a phone: the page moving sideways when you swipe, or anything hidden behind the bottom bar.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$Every Educator page and every course tab looks tidy on a computer and on a phone.$t$, '/educator', 'normal'),
($t$Build a recorded course: modules, lessons and a quiz$t$, $t$Build a recorded course: modules, lessons and a quiz$t$, $t$Educator · Functionality$t$, $t$Who you need to be
Educator

Before you start
Your account must hold the Educator role (the Global team gives it under Members and roles). A Local Admin tester asks the Global team for it before starting.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Educator". On a phone: tap "More", then "Your teaching".

What to do
1. Press "New course". Choose "Recorded", fill in "Title" (start with TEST) and "One line about it", and press "Start building".
2. On "Curriculum", name your first module and press "Add module". Add a second one.
3. Under the first module, press "Lesson". Click the new lesson to open it.
4. Fill in "Lesson title", paste a YouTube or Vimeo link under "Video", write a few lines under "Write the lesson", and set "Minutes". Tick "Free preview" and "Live for learners". Add a small file under "Files to download". Press "Save lesson".
5. Back on Curriculum, move the lesson down and up with the arrows.
6. Under the second module, press "Quiz". Open it, set "Pass mark, percent", write two questions with their answers, and press "Save questions".
7. Press "Preview" at the top to see the course as a learner would.

What to look at
- Whether the video shows inside the lesson.
- Whether the length on Overview adds up from the lessons' minutes.
- Whether the file can be downloaded in the preview.
- Whether the free preview lesson is marked as such.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$The course is started, both modules and the lesson and quiz save, moving lessons works, and the preview shows the video, the file and the quiz.$t$, '/educator/new', 'high'),
($t$Price a course, publish it, and answer the Global team$t$, $t$Price a course, publish it, and answer the Global team$t$, $t$Educator · Functionality$t$, $t$Who you need to be
Educator

Before you start
1. Your account must hold the Educator role (the Global team gives it under Members and roles). A Local Admin tester asks the Global team for it before starting.
2. Use the TEST course from "Build a recorded course: modules, lessons and a quiz". A Global Admin tester reads it (see "Approve a course from an educator"); agree a time with them.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Educator". On a phone: tap "More", then "Your teaching".
3. Open your TEST course.

What to do
1. On "Details", fill in what learners will get and who it is for, and press "Save details".
2. On "Price and access", set "Price for everybody" and "Price for members" (members should pay less), and press "Save price and access".
3. On "Overview", read the "Ready to publish" list. Use "Add" beside anything not ticked, until "Publish" can be pressed.
4. Press "Publish". The course now says "Waiting for the Global team".
5. When the Global team sends it back, read their note at the top of Overview, change the course, and press "Publish" again.
6. Once it says "Published", find it under Learning as a member. Then press "Unpublish" and check it leaves Learning.

What to look at
- Whether "Publish" stays greyed out until the essentials are done.
- Whether the course stays out of Learning until the Global team approves it.
- Whether you are told when the Global team answers.
- Whether the member and non-member prices show correctly on the course page.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$Publishing needs the essentials, the course waits for the Global team, their note reaches you, it goes live only once approved, and unpublishing takes it out of Learning.$t$, '/educator', 'high'),
($t$Start here: the Pods and Groups workspace$t$, $t$Start here: the Pods and Groups workspace$t$, $t$Pods and Groups · Visual flow$t$, $t$Who you need to be
Pod or Group lead

Before you start
You must lead a TEST Pod or Industry Group: the Global team names you under Groups and Pods, or approves a Pod you proposed.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Pods and Groups". On a phone: tap "More", then "Pods and Groups you lead".

What to do
1. Read the sidebar. Under "Pods and Groups": Overview, Requests to join and Meetings.
2. On "What you lead", find "Waiting for you" (requests to join what you lead) and a card for each Pod or Group you lead, with "Manage".
3. Open "Requests to join" and "Meetings".
4. To go back to the member side, use the same "ExpatPreneurs" box and choose "Member space".
5. On a phone, the bottom bar shows "Overview", "Requests", "Meetings" and "Member view". Look at each page there too.

What to look at
- That every page opens and shows only what you lead.
- That switching between "Pods and Groups" and "Member space" works both ways.
- Text that is cut off, overlapping, too small to read, or running off the screen.
- Pictures that do not load, look stretched or blurry, or leave grey boxes.
- Buttons, cards and boxes that do not line up with each other.
- Spacing that looks cramped in one place and empty in another.
- Anything that looks different in style from the rest of the site (fonts, colours, corners).
- On a phone: the page moving sideways when you swipe, or anything hidden behind the bottom bar.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$You can switch into the Pods and Groups workspace, open every page in it, and it shows only what you lead.$t$, '/pods-and-groups', 'high'),
($t$Lead a Pod: accept, decline and look after members$t$, $t$Lead a Pod: accept, decline and look after members$t$, $t$Pods and Groups · Functionality$t$, $t$Who you need to be
Pod or Group lead

Before you start
1. You must lead a TEST Pod or Industry Group: the Global team names you under Groups and Pods, or approves a Pod you proposed.
2. For this task it must be a Pod. A second tester asks to join it.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Pods and Groups". On a phone: tap "More", then "Pods and Groups you lead".

What to do
1. On "What you lead", find your TEST Pod and its request under "Waiting for you".
2. Press "Add a line", write a short welcome, then press "Accept".
3. Ask the second tester to withdraw and ask again, or ask a third to ask. This time press "Decline".
4. Open your Pod with "Manage". Under "In it", press "Remove" next to one person, then "Take out".
5. Under "Settings", change "Places", "How often it meets" and "Ends on", and press "Save".
6. Press "Schedule a meeting" and schedule one for next week.

What to look at
- Whether people from other Villages show their Village beside their name.
- Whether accepting fills a place and declining tells the person, with your line.
- Whether a full Pod refuses another accept.
- Whether the meeting appears under "Coming up".

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$Requests arrive with the person's Village, accepting and declining work and each person is told, removing works, settings save, and the meeting is scheduled for the people in the Pod.$t$, '/pods-and-groups', 'high'),
($t$Lead an Industry Group: requests, members and settings$t$, $t$Lead an Industry Group: requests, members and settings$t$, $t$Pods and Groups · Functionality$t$, $t$Who you need to be
Pod or Group lead

Before you start
1. You must lead a TEST Pod or Industry Group: the Global team names you under Groups and Pods, or approves a Pod you proposed.
2. For this task it must be an Industry Group. A second tester asks to join it (see "Ask to join an Industry Group, then leave it").

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Pods and Groups". On a phone: tap "More", then "Pods and Groups you lead".

What to do
1. Open "Requests to join". Find the request under "Waiting for you" and press "Accept".
2. Open your Group with "Manage" on "What you lead". Check the person is now under "In it".
3. Under "Settings", change "What it is about", paste a link under "WhatsApp group link", and set "Status" to "Paused, no new requests". Press "Save".
4. Ask the second tester to open the Group page: they should see the WhatsApp link, and a person not in it should not be able to ask to join while it is paused.
5. Set "Status" back to "Open, taking requests" and save.
6. If you are not in the Group yourself, press "Add myself".

What to look at
- Whether the answered request moves under "Answered".
- Whether the WhatsApp link shows only to people in the Group.
- Whether "Paused" stops new requests.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$Accepting puts the person in the Group, settings save, the WhatsApp link shows only to people in it, and pausing stops new requests.$t$, '/pods-and-groups', 'normal'),
($t$Schedule and run a meeting for your Pod or Group$t$, $t$Schedule and run a meeting for your Pod or Group$t$, $t$Pods and Groups · Functionality$t$, $t$Who you need to be
Pod or Group lead

Before you start
1. You must lead a TEST Pod or Industry Group: the Global team names you under Groups and Pods, or approves a Pod you proposed.
2. Agree a time with a second tester who is in your Pod or Group, and a third who is not in it.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Pods and Groups". On a phone: tap "More", then "Pods and Groups you lead".
3. In the sidebar, click "Meetings".

What to do
1. Wherever you type a name or a title, start it with TEST (for example "TEST Amina Bello"). This lets the team find and remove test data later.
2. Under "For", choose your TEST Pod or Group. Fill in "Title", "What it is for", "Date", "Time" and "Time zone". Keep "Use a lobby" ticked and choose "Do not record". Press "Open a room".
3. Check the meeting shows under "Coming up".
4. Ask the tester who is in it to open their Live page and find the meeting. Ask the tester who is not in it to look too: they should not see it.
5. At the agreed time, open the meeting from "Coming up" and go in. Let the second tester in when they knock.
6. Leave the room when you are done.

What to look at
- Whether the meeting reaches only the people in your Pod or Group.
- Whether they get a reminder before it starts.
- Whether "Live now" shows on Meetings while it is running.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$The meeting is scheduled, only the people in the Pod or Group see it and are reminded, and you can run it and let them in.$t$, '/pods-and-groups/rooms', 'normal'),
($t$A full Pod, a paused Pod and a closed Pod$t$, $t$A full Pod, a paused Pod and a closed Pod$t$, $t$Pods and Groups · Functionality$t$, $t$Who you need to be
Pod or Group lead

Before you start
1. You must lead a TEST Pod or Industry Group: the Global team names you under Groups and Pods, or approves a Pod you proposed.
2. For this task it must be a Pod with at least three people in it. A second tester, not in the Pod, helps.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Pods and Groups". On a phone: tap "More", then "Pods and Groups you lead".
3. On "What you lead", open your TEST Pod with "Manage".

What to do
1. Under "Settings", set "Places" to the number of people already in it, and press "Save".
2. Ask the second tester to open the Pod's page. It should say "This Pod is full", with no way to ask.
3. If somebody asked before it filled up, try to "Accept" them. It should be refused and say the Pod is full.
4. Give it one more place and save. Set "Status" to "Paused, no new requests" and save. Ask the second tester to look again.
5. Set "Status" to "Closed" and save. Check how the Pod now shows on the member Pods page.
6. Put "Status" back to "Open, taking requests" and save.

What to look at
- Whether a full Pod refuses another accept and says why.
- Whether a paused or closed Pod stops new requests.
- Whether the wording on the member side matches what you set.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$A full Pod takes nobody else and says so, a paused or closed Pod stops new requests, and opening it again lets people ask.$t$, '/pods-and-groups', 'normal'),
($t$You only see and change what you lead$t$, $t$You only see and change what you lead$t$, $t$Pods and Groups · Functionality$t$, $t$Who you need to be
Pod or Group lead

Before you start
1. You must lead a TEST Pod or Industry Group: the Global team names you under Groups and Pods, or approves a Pod you proposed.
2. You need a Global Admin tester for the last steps, and it helps if another tester leads a different TEST Pod or Group.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. Click the "ExpatPreneurs" box at the top of the sidebar and choose "Pods and Groups". On a phone: tap "More", then "Pods and Groups you lead".

What to do
1. On "What you lead" and "Requests to join", check that only your own Pods and Groups, and their requests, are listed.
2. Open your Pod or Group with "Manage". Check there is no way to change who leads it: only the Global team names a lead.
3. Ask the other lead for the address of their "Manage" page and open it yourself. You should not be able to see or change anything there.
4. Ask the Global Admin tester to end your lead role under Members and roles.
5. Reload the page. The "Pods and Groups" workspace should be gone from the "ExpatPreneurs" box, and the address should no longer show what you led.
6. Ask the Global Admin tester to name you as lead again.

What to look at
- Whether anything that is not yours can be seen or changed.
- Whether losing the role takes the workspace away straight after a reload.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$You see and change only what you lead, you cannot change who leads, and the workspace goes when the Global team ends the role.$t$, '/pods-and-groups', 'normal')
),
changed as (
  update test_tasks t
     set title = v.title,
         area = v.area,
         instructions = v.instructions,
         expected = v.expected,
         start_path = v.start_path,
         priority = v.priority,
         updated_at = now()
    from v
   where t.title in (v.old_title, v.title)
  returning t.title
)
insert into test_tasks (title, area, instructions, expected, start_path, priority, status, for_everyone, created_by)
select v.title, v.area, v.instructions, v.expected, v.start_path, v.priority, 'open', true,
       (select id from auth.users where email = 'realexpatpreneur@gmail.com' limit 1)
  from v
 where not exists (select 1 from test_tasks t where t.title in (v.old_title, v.title))
   and v.title not in (select title from changed);
