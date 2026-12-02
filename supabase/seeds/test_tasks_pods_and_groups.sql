-- Tester program: the three tasks changed for the Pods and Groups
-- workspace. Two are rewritten because members now ask to join rather
-- than join; the third is new, for the people who lead a Pod. Run after
-- 0107_pods_and_groups.sql.
--
-- Existing tasks are updated in place (their reports are kept); tasks that
-- are not there yet are added. Safe to run more than once.

with v(old_title, title, area, instructions, expected, start_path, priority) as (values
($t$Join and leave an Industry Group$t$, $t$Ask to join an Industry Group, then leave it$t$, $t$Member · Functionality$t$, $t$Who you need to be
Member

Before you start
Joining needs Village Membership. You need a second tester who leads a TEST Industry Group (the Global team names the lead), or the Global team to accept for you.

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. In the sidebar, open "Your groups" and click "Industry Groups".

What to do
1. Open the TEST group and press "Ask to join". Write a line for the lead and press "Send the request".
2. Check the page now says "You asked to join". Press "Withdraw", then ask again.
3. Wait for the lead to accept (you get a notification). Open the group again and find yourself in its members.
4. Press "Leave the Group".

What to look at
- Whether asking, withdrawing and asking again all work.
- Whether the notification arrives when the lead answers.
- What happens if your account does not have Village Membership.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$You ask, can withdraw and ask again, are told when the lead accepts, then appear in the members and can leave. Without Village Membership, the page explains why.$t$, '/groups', 'low'),
($t$Propose a Pod, then join one$t$, $t$Propose a Pod, then ask to join one$t$, $t$Member · Functionality$t$, $t$Who you need to be
Member

How to get there
1. Go to expatpreneur.vercel.app/login, type your email and password, and press "Sign in". You land on "Feed"; the left sidebar is your menu.
2. In the sidebar, open "Your groups" and click "Pods".

What to do
1. Press "Propose a Pod".
2. Fill in "What would you call it?" (start with TEST), "What is it for?", "How often would you meet?" and "When would it end?". Press "Propose it".
3. Back on Pods, check that no Pod shows a Village: each says "Every Village".
4. Open a Pod that is forming and press "Ask to join", then "Send the request".

What to look at
- Whether your proposal is received.
- Whether the Pod page then says you asked, and the Pods list shows "You asked to join".
- Whether a full Pod says "This Pod is full" instead of offering to ask.

What to send back
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$The proposal waits for the Global team, and asking to join a Pod leaves a request for its lead rather than putting you straight in.$t$, '/pods/propose', 'low'),
($t$Lead a Pod: accept, decline and look after members$t$, $t$Lead a Pod: accept, decline and look after members$t$, $t$Member · Functionality$t$, $t$Who you need to be
Member

Before you start
You must be the lead of a TEST Pod: the Global team names you under Groups and Pods, or approves a Pod you proposed. A second tester asks to join it.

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
Mark it "Passed", "Failed" or "Blocked", say what you did and saw, and paste a screenshot of anything wrong.$t$, $t$Requests arrive with the person's Village, accepting and declining work and each person is told, removing works, settings save, and the meeting is scheduled for the people in the Pod.$t$, '/pods-and-groups', 'high')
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
