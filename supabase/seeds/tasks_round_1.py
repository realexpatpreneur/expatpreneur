# The round 1 test tasks, written so that somebody who has never seen the
# platform can follow them. Run this file to print the SQL that loads them:
#   python3 supabase/seeds/tasks_round_1.py > supabase/seeds/test_tasks_round_1_v3.sql
#
# Every task's instructions use the same sections, in this order, so the
# pages can show them as headings and numbered steps:
#   Who you need to be / Before you start / How to get there / What to do /
#   What to look at / What to send back

SITE = "expatpreneur.vercel.app"

# ------------------------------------------------------------------ shared steps

PRIVATE = (
    "Open a private window so you are not signed in. In Chrome or Edge: the menu "
    "with three dots, then \"New Incognito window\" (Edge calls it \"New InPrivate window\"). "
    "In Safari: File, then \"New Private Window\". On a phone: open a private tab in your browser."
)

LOGIN = [
    f"Go to {SITE}/login.",
    "Under \"Welcome back.\", keep \"With a password\" selected, type your email and password, and press \"Sign in\".",
    "You land on \"Feed\", your member home page. The left sidebar is your menu.",
]

SIDEBAR_TIP = (
    "Sidebar sections that are closed show a small number (how many pages they hold) and an arrow. "
    "Click the section name to open it."
)

TO_ADMIN = LOGIN + [
    "At the very top of the left sidebar, click the box that says \"ExpatPreneurs\" with a small arrow. A list called \"Workspaces\" opens.",
    "Choose \"Local Admin\". The sidebar changes to the admin sections: \"People\", \"What is on\", \"What there is to read\" and \"Listening\".",
    "On a phone: tap \"More\" in the bottom bar, then under \"Your workspaces\" tap \"Admin workspace\".",
]

TO_GLOBAL = LOGIN + [
    "At the very top of the left sidebar, click the box that says \"ExpatPreneurs\" with a small arrow. A list called \"Workspaces\" opens.",
    "Choose \"Global team\". The sidebar changes to the Global sections: \"Network\", \"Content\", \"Money and marketplaces\" and \"Insight\".",
    "On a phone: tap \"More\" in the bottom bar, then under \"Your workspaces\" tap \"The Global team\".",
]

TO_EDU = LOGIN + [
    "At the very top of the left sidebar, click the box that says \"ExpatPreneurs\" with a small arrow. A list called \"Workspaces\" opens.",
    "Choose \"Educator\". The page is called \"Your teaching\".",
    "On a phone: tap \"More\" in the bottom bar, then tap \"Your teaching\".",
]

TO_PG = LOGIN + [
    "At the very top of the left sidebar, click the box that says \"ExpatPreneurs\" with a small arrow. A list called \"Workspaces\" opens.",
    "Choose \"Pods and Groups\". The page is called \"What you lead\".",
    "On a phone: tap \"More\" in the bottom bar, then tap \"Pods and Groups you lead\".",
]

SEND = [
    "On your Testing page, open this task and choose \"Passed\", \"Failed\" or \"Blocked\".",
    "In \"What happened\", say what you did and what you saw, in order.",
    "Add a screenshot of anything that looks wrong or does not work. You can press Ctrl and V (Cmd and V on a Mac) to paste a screenshot straight in.",
]

VISUAL_LOOK = [
    "Text that is cut off, overlapping, too small to read, or running off the screen.",
    "Pictures that do not load, look stretched or blurry, or leave grey boxes.",
    "Buttons, cards and boxes that do not line up with each other.",
    "Spacing that looks cramped in one place and empty in another.",
    "Anything that looks different in style from the rest of the site (fonts, colours, corners).",
    "On a phone: the page moving sideways when you swipe, or anything hidden behind the bottom bar.",
]

WHO_VISITOR = "Nobody. You must not be signed in. " + PRIVATE
WHO_MEMBER = "A member. You need a member account (an email and password) on the platform."
WHO_ADMIN = "A Local Admin. Your account must hold the Local Admin role for a Village (the Global team gives it)."
WHO_GLOBAL = "A Global Admin. Your account must hold the Global Admin role."
WHO_EDU = "An Educator. Your account must hold the Educator role (the Global team gives it under Members and roles). A Local Admin tester asks the Global team for it before starting."
WHO_PG = "A Pod or Group lead. You must lead a TEST Pod or Industry Group: the Global team names you under Groups and Pods, or approves a Pod you proposed."

TEST_NAMES = "Wherever you type a name or a title, start it with TEST (for example \"TEST Amina Bello\"). This lets the team find and remove test data later."


# What a tester sees at the top of a task is only the role. Anything else
# about who they need to be, and the private window for visitors, goes into
# "Before you start".
ROLES = [
    (WHO_VISITOR, "Visitor, not signed in"),
    (WHO_MEMBER, "Member"),
    (WHO_ADMIN, "Local Admin"),
    (WHO_GLOBAL, "Global Admin"),
    (WHO_EDU, "Educator"),
    (WHO_PG, "Pod or Group lead"),
]

SIGN_IN = f"Go to {SITE}/login, type your email and password, and press \"Sign in\". You land on \"Feed\"; the left sidebar is your menu."

# The long ways in, as written above, are shortened to these.
WAYS_IN = [
    (TO_ADMIN, [SIGN_IN, "Click the \"ExpatPreneurs\" box at the top of the sidebar and choose \"Local Admin\". On a phone: tap \"More\", then \"Admin workspace\"."]),
    (TO_GLOBAL, [SIGN_IN, "Click the \"ExpatPreneurs\" box at the top of the sidebar and choose \"Global team\". On a phone: tap \"More\", then \"The Global team\"."]),
    (TO_EDU, [SIGN_IN, "Click the \"ExpatPreneurs\" box at the top of the sidebar and choose \"Educator\". On a phone: tap \"More\", then \"Your teaching\"."]),
    (TO_PG, [SIGN_IN, "Click the \"ExpatPreneurs\" box at the top of the sidebar and choose \"Pods and Groups\". On a phone: tap \"More\", then \"Pods and Groups you lead\"."]),
    (LOGIN, [SIGN_IN]),
]

SEND_LINE = "Mark it \"Passed\", \"Failed\" or \"Blocked\", say what you did and saw, and paste a screenshot of anything wrong."


def split_who(who):
    for full, label in ROLES:
        if who.startswith(full):
            extra = who[len(full):].strip()
            notes = [PRIVATE] if full == WHO_VISITOR else []
            # For the Educator and the Pod or Group lead, what the account
            # needs is not obvious, so it goes under Before you start.
            if full in (WHO_EDU, WHO_PG):
                notes.append(full.split(". ", 1)[1])
            if extra:
                notes.append(extra)
            return label, notes
    raise ValueError(who)


def shorten(get):
    for full, short in WAYS_IN:
        if list(get[: len(full)]) == full:
            return short + list(get[len(full):])
    return list(get)


def task(title, area, start, priority, who, get, do, look, send=(), before=None, expected=""):
    label, notes = split_who(who)
    if before:
        notes += [before] if isinstance(before, str) else list(before)
    parts = [("Who you need to be", label)]
    if notes:
        parts.append(("Before you start", notes[0] if len(notes) == 1 else notes))
    parts.append(("How to get there", shorten(get)))
    parts.append(("What to do", do))
    parts.append(("What to look at", look))
    parts.append(("What to send back", list(send) + [SEND_LINE] if send else SEND_LINE))
    lines = []
    for head, body in parts:
        lines.append(head)
        if isinstance(body, str):
            lines.append(body)
        elif head in ("What to look at",):
            lines += [f"- {x}" for x in body]
        else:
            lines += [f"{i}. {x}" for i, x in enumerate(body, 1)]
        lines.append("")
    return dict(title=title, area=area, start=start, priority=priority, instructions="\n".join(lines).strip(), expected=expected)


T = []
V, VF = "Visitor · Visual flow", "Visitor · Functionality"
M, MF = "Member · Visual flow", "Member · Functionality"
L, LF = "Local Admin · Visual flow", "Local Admin · Functionality"
G, GF = "Global Admin · Visual flow", "Global Admin · Functionality"
E, EF = "Educator · Visual flow", "Educator · Functionality"
P, PF = "Pods and Groups · Visual flow", "Pods and Groups · Functionality"

# ================================================================== START HERE

T.append(task(
    "Start here: how the public website is laid out", V, "/", "high", WHO_VISITOR,
    [f"In the private window, go to {SITE}."],
    [
        "Read the top bar. From left to right: the ExpatPreneurs Global name (it always brings you home), then \"Discover\", \"How it works\", \"Events\", \"Watch & Listen\", a search button, \"Log in\" and a dark \"Request your invitation\" button.",
        "Scroll to the very bottom. The footer has a newsletter box (\"The monthly newsletter\") and five columns: \"Explore\", \"Villages\", \"Marketplace\", \"Stories\" and \"Company\".",
        "Make the window narrow, or open the site on a phone. The top links fold into a \"Menu\" button. Tap it and check the same pages are listed.",
        "Click each top bar link once and use the browser's back button to come home.",
    ],
    [
        "That every top bar link opens a page whose heading matches the link.",
        "That the \"Menu\" button works on a phone.",
        "That you understand where things live. If anything is confusing, say what and why.",
    ],
    expected="You can name where each main public page is, and every link in the top bar and menu works.",
))

T.append(task(
    "Start here: how the member workspace is laid out", M, "/home", "high", WHO_MEMBER,
    LOGIN,
    [
        "Look at the left sidebar. At the top is a box with \"ExpatPreneurs\" and your Village name. That box switches workspaces if your account has more than one.",
        "Below it are sections: \"Home\" (Feed, For you, Messages, Notifications, Directory, Search), \"Your Village\", \"Your groups\", \"Work\", \"Media\" and \"You\". Click each closed section to open it and see its pages.",
        SIDEBAR_TIP,
        "At the bottom of the sidebar is your name and photo (\"View profile\") and a gear (Settings).",
        "Across the top: a button that hides the sidebar, a search bar (press the / key to jump into it), \"Website\" (the public site), a dark \"Post an Ask or Offer\" button, and a bell (notifications).",
        "On a phone the sidebar is hidden. Instead there is a bar at the bottom with \"Home\", \"Village\", \"Events\", \"Messages\" and \"More\". \"More\" lists every page.",
    ],
    [
        "That every section opens and every page in it loads.",
        "That you can find your way back to Feed from anywhere.",
        "Anything you would not have found without these instructions.",
    ],
    expected="You can reach every member page from the sidebar on a computer and from \"More\" on a phone.",
))

T.append(task(
    "Start here: how the Local Admin workspace is laid out", L, "/admin", "high", WHO_ADMIN,
    TO_ADMIN,
    [
        "Read the sidebar sections. \"People\": Overview, Invitation requests, Members, Circles, Member care, Add someone, WhatsApp sync, Moves, Village mix, Leadership. \"What is on\": Events, Live rooms, Announcements, Partnered events. \"What there is to read\": Resources, Watch and Listen. \"Listening\": Reports, Suggestion box, Insight, Village settings.",
        SIDEBAR_TIP,
        "Open \"Overview\". It has a \"To do\" list of things waiting on you, and how the Village is doing this month.",
        "To go back to the member side, use the same \"ExpatPreneurs\" box and choose \"Your space\".",
        "On a phone, the bottom bar shows \"Overview\", \"Review\", \"Members\", \"Circles\" and \"More\".",
    ],
    [
        "That every admin page opens.",
        "That switching between \"Local Admin\" and \"Your space\" works both ways.",
    ],
    expected="You can switch into the Local Admin workspace and open every page in it.",
))

T.append(task(
    "Start here: how the Global team workspace is laid out", G, "/global", "high", WHO_GLOBAL,
    TO_GLOBAL,
    [
        "Read the sidebar sections. \"Network\": Overview, Invitation requests, Villages, Events, City suggestions, Members and roles, Permissions, Plans and benefits, Nationality limits, Groups and Pods, Requests, Moderation, Suggestions, Testing. \"Content\": Pages, Wording, Menus, Articles, Photos and consent, Resources library, Watch and Listen, Emails. \"Money and marketplaces\": Payments and tickets, Team recognition, Educators and courses, Business listings, Partnered events, Market pathways. \"Insight\": Analytics, Network intelligence, Audit log, System settings.",
        SIDEBAR_TIP,
        "Note: \"Invitation requests\" and \"Watch and Listen\" open pages shared with the Local Admin workspace. Say in your report whether that is confusing.",
        "On a phone, the bottom bar shows \"Overview\", \"Decisions\", \"Villages\", \"Members\" and \"More\".",
    ],
    [
        "That every Global page opens.",
        "Which links take you out of the Global workspace without warning.",
    ],
    expected="You can open every Global page and switch back to the member side.",
))

# ================================================================== VISITOR · VISUAL FLOW

T.append(task(
    "Landing page on a computer", V, "/", "high", WHO_VISITOR,
    [f"In the private window, go to {SITE}. Make the window full size."],
    [
        "Read the first screen: the headline \"Arrive as an Expat. Build like a local.\" and the buttons under it.",
        "Scroll slowly to the bottom. The sections are, in order: the story of Tomás (five short steps), the Villages, Ask and Offer examples, \"Seven steps from new in town to known in the room\", the plans, and the footer.",
        "Press each button you pass once (\"Request your invitation\", \"Find your Village\", \"See how it works\", \"Explore Dubai\") and come back with the browser's back button.",
    ],
    VISUAL_LOOK,
    ["Name the section each problem is in (for example \"the Villages cards\")."],
    expected="Every section loads with its photos, the text is easy to read, nothing overlaps or is cut off, and every button opens the page it names.",
))

T.append(task(
    "Landing page on a phone", V, "/", "high",
    WHO_VISITOR + " Use a phone for this one.",
    [f"On your phone, open a private tab and go to {SITE}."],
    [
        "Scroll the whole page from top to bottom.",
        "Tap \"Menu\" at the top, look at the list, and close it.",
        "Try to drag the page left and right.",
        "Turn the phone sideways and look again, then turn it back.",
        "Tap \"Request your invitation\" and check the form fits the screen.",
    ],
    VISUAL_LOOK,
    ["Say which phone and browser you used."],
    expected="The menu opens and closes cleanly, every section fits the screen, the page never moves sideways, and text is readable without zooming.",
))

T.append(task(
    "Discover and How it works pages", V, "/discover", "normal", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "Click \"Discover\" in the top bar. Later, click \"How it works\"."],
    [
        "On Discover, scroll through: Villages, Members you will meet, Circles, Industry Groups and Pods, Events, Learning and business, Watch and listen.",
        "On How it works, scroll through the seven steps (Request an invitation, Review, Welcome, You are in, Join your Circle, Take part, Move with you).",
        "Do both on a computer and then on a phone.",
    ],
    VISUAL_LOOK + ["Whether the seven steps read in order and make sense to a newcomer."],
    expected="Both pages read clearly, the steps are in order, cards line up and photos load on a computer and a phone.",
))

T.append(task(
    "Villages list and one Village page", V, "/villages", "normal", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "Scroll to the footer and click \"All Villages\" under \"Villages\"."],
    [
        "Look at each Village card: its picture, name and status (for example \"Launching soon\").",
        "Open the Dubai Village. Read \"Upcoming events\", \"Your Local Admins\" and \"Joining Dubai\".",
        "Go back and open the Global Village from the footer (\"Global\").",
    ],
    VISUAL_LOOK + ["Whether it is clear which Villages are open and which are not yet."],
    expected="Every card has a picture, the status is clear, and the Village pages show their admins, events and how to join.",
))

T.append(task(
    "Events list and one event page", V, "/events", "normal", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "Click \"Events\" in the top bar."],
    [
        "Read the page. If \"Coming up\" lists events, open one.",
        "On an event page, look at the date and time, \"Where\" with its map, \"About this event\", and the register button.",
        "If no events are listed, check that the page says so clearly instead of looking broken.",
    ],
    VISUAL_LOOK + ["Whether the date, time and place are easy to find."],
    expected="Dates and times are clear, the map shows the place, the register button is obvious, and an empty list says so politely.",
))

T.append(task(
    "Businesses, Learning, Media and Watch and Listen pages", V, "/businesses", "normal", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "Scroll to the footer. \"Businesses\" and \"Learning\" are under \"Marketplace\". \"Media\", \"Videos\" and \"Podcasts\" are under \"Stories\". \"Watch & Listen\" is also in the top bar."],
    [
        "Open Businesses and then one business (for example Casa Tinta).",
        "Open Learning and then one course.",
        "Open Media and then one story.",
        "Open Watch & Listen and then one episode or video.",
    ],
    VISUAL_LOOK + ["Whether prices on courses are clear.", "Whether a video plays inside the page or says where to watch it."],
    expected="Every list and detail page loads with its pictures, course prices are clear, stories read well, and episodes play or say where to watch.",
))

T.append(task(
    "Footer, legal pages and the smaller pages", V, "/legal/privacy", "low", WHO_VISITOR,
    [f"In the private window, go to {SITE} and scroll to the footer."],
    [
        "Under \"Company\", open \"Privacy\", \"Terms\" and \"Cookies\".",
        "Open \"Contact\", \"Log in\" and \"Request your invitation\".",
        "Sign up box: look at \"The monthly newsletter\" in the footer without sending it.",
    ],
    VISUAL_LOOK + ["Whether these smaller pages look as finished as the home page."],
    expected="Legal pages are readable with clear headings, and Contact, Log in and the invitation form match the rest of the site.",
))

# ================================================================== VISITOR · FUNCTIONALITY

T.append(task(
    "Apply for an invitation", VF, "/apply", "high", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "Press the dark \"Request your invitation\" button in the top bar."],
    [
        TEST_NAMES + " Use an email address you can open.",
        "Step 1, \"About you\": leave \"First name\" empty and press the button to go on. Note what happens. Then fill in every field and go on.",
        "Step 2, \"Your business\": fill it in. Press \"Back\" once and check step 1 still has what you typed, then go forward again.",
        "Step 3, \"Good fit\": choose a Village under \"Which Village would you like to join?\", fill in \"What I am looking for\" and \"What I can help with\", and answer the rest.",
        "Step 4, \"Review\": check your answers and send.",
        "On the page that opens, write down \"Your reference\" (you need it for the next task).",
        "Check your email inbox and spam folder for a confirmation. Note the time you sent the form.",
    ],
    [
        "Whether empty required fields are pointed out clearly, on the right step.",
        "Whether going back keeps what you typed.",
        "Whether the confirmation page shows a reference.",
        "Whether an email arrives within five minutes.",
    ],
    ["Your reference, and whether the email arrived (and when)."],
    expected="Empty required fields are pointed out, each step keeps what you typed, the form sends, the confirmation page shows a reference, and an email arrives if emails are switched on.",
))

T.append(task(
    "Check where an application stands", VF, "/apply/status", "normal", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "In the footer under \"Explore\", click \"Your invitation request\"."],
    [
        "Before you start: do the task \"Apply for an invitation\" first, and have its reference ready.",
        "Under \"Where your request stands\", type the email you applied with in \"The email address you used\" and the reference in \"Your reference\". Press \"Check\".",
        "Now try your email with a wrong reference.",
        "Now try an email that never applied.",
        "Click \"Lost the reference?\" and follow what it says.",
    ],
    [
        "Whether your own request shows its current stage.",
        "Whether wrong details get a clear, polite answer that gives nothing away about other people.",
    ],
    expected="Your own request shows where it stands. Wrong or unknown details get a clear answer that reveals nothing.",
))

T.append(task(
    "Log in, wrong password and forgotten password", VF, "/login", "high",
    WHO_MEMBER + " Start signed out, and have the email inbox of your member account open.",
    [f"Open a private window and go to {SITE}/login (or press \"Log in\" in the top bar)."],
    [
        "With \"With a password\" selected, type your email and a wrong password, and press \"Sign in\". Note the message.",
        "Type the right password and sign in. You should land on \"Feed\".",
        "Sign out: at the bottom of the sidebar, click the gear to open Settings, stay on the \"Account\" tab, and press \"Sign out\" under \"Signing out\". On a phone: \"More\", then \"Log out\".",
        "Back on the login page, click \"Reset it here\" under \"Forgotten your password?\". Ask for a reset and follow the email.",
        "Set a new password and sign in with it.",
        "Also try \"Email me a link\" and note what it says.",
    ],
    [
        "Whether a wrong password gets a clear message.",
        "Whether the reset email arrives (check spam) and the link works.",
        "Whether \"Email me a link\" works or explains why it cannot.",
    ],
    expected="A wrong password gives a clear message, the right one opens Feed, the reset email arrives and works, and the email link either works or says why it cannot.",
))

T.append(task(
    "Member pages send a visitor to log in", VF, "/home", "high", WHO_VISITOR,
    ["Use a private window where you are not signed in."],
    [
        f"Type each of these into the address bar, one at a time, and press Enter: {SITE}/home, {SITE}/messages, {SITE}/my-village, {SITE}/admin, {SITE}/global.",
        "Note where each one takes you.",
        "On the login page that opens, sign in with a member account and note where you land.",
    ],
    [
        "That none of these pages show members' information to someone signed out.",
        "That after signing in you land on the page you asked for, if your account is allowed there.",
    ],
    expected="Each address sends you to Log in, and after signing in you land on the page you asked for (or are told you do not have access).",
))

T.append(task(
    "Every menu and footer link works", VF, "/", "normal", WHO_VISITOR,
    [f"In the private window, go to {SITE}."],
    [
        "Click every link in the top bar, one by one, coming back each time.",
        "Click every link in the five footer columns: \"Explore\", \"Villages\", \"Marketplace\", \"Stories\", \"Company\".",
        "On a phone, open \"Menu\" and tap every link there too.",
    ],
    ["Any link that opens an empty page, an error, the wrong page, or the same page."],
    ["List each broken link by its name and the column it is in."],
    expected="Every link opens the page its name promises.",
))

T.append(task(
    "Suggest a city for a new Village", VF, "/villages/suggest", "low", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "In the footer under \"Villages\", click \"Suggest a city\"."],
    [
        TEST_NAMES + " Use a city name that starts with TEST too.",
        "Press \"Send\" with \"Your name\" empty. Note what happens.",
        "Fill in \"Your name\", \"Email\", the city, \"Tell us about yourself\" and \"Who do you already know in that city?\", then press \"Send\".",
    ],
    ["Whether missing fields are pointed out.", "Whether a thank-you appears after sending."],
    expected="Missing fields are pointed out, and a sent suggestion shows a thank-you. The Global team sees it under City suggestions.",
))

T.append(task(
    "Send a message through Contact", VF, "/contact", "low", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "In the footer under \"Company\", click \"Contact\". Later, click \"Partnerships\"."],
    [
        "Start your message with TEST.",
        "Fill in \"Full name\", \"Email\", \"Village\" and \"Message\", and press \"Send\".",
        "Go back to the footer, click \"Partnerships\", and send a second TEST message.",
    ],
    ["Whether each message sends with a clear confirmation."],
    expected="Each message sends with a confirmation. The Global team sees both under Requests.",
))

T.append(task(
    "Register for a public event as a guest", VF, "/events", "high", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "Click \"Events\" in the top bar."],
    [
        "Before you start: there must be a public event on this page. If \"Coming up\" is empty, choose \"Blocked\" and say so; the Local Admin tester creates one in the task \"Create an event through every step\".",
        "Open a free public event.",
        "Press \"Register as a visitor\". Fill in \"Full name\" (start with TEST), \"Email\", \"Company\", \"City you live in\" and \"What would you like to get from this event?\", then send.",
        "Use the calendar link on the event page to add it to your calendar.",
        "Try to register again with the same email.",
    ],
    ["Whether you get a confirmation on screen and by email.", "Whether registering twice is handled without a second place."],
    expected="You get a confirmation, the calendar link adds the event, and a second registration with the same email is handled without a duplicate.",
))

T.append(task(
    "Contact a business from its public page", VF, "/businesses", "low", WHO_VISITOR,
    [f"In the private window, go to {SITE}.", "In the footer under \"Marketplace\", click \"Businesses\", then open any business."],
    [
        "Scroll to \"Contact\" followed by the business name.",
        "Fill in \"Your name\" (start with TEST), \"Email\" and \"Message\", and press \"Send message\".",
    ],
    ["Whether the form sends with a confirmation."],
    expected="The form sends with a confirmation, and the owner gets the message by email if emails are switched on.",
))

T.append(task(
    "Sign up for the newsletter", VF, "/media", "low", WHO_VISITOR,
    [f"In the private window, go to {SITE} and scroll to the footer."],
    [
        "In \"The monthly newsletter\" box, type an email you can open and press \"Subscribe\".",
        "Do it again with the same email.",
    ],
    ["Whether the first sign-up is confirmed.", "Whether the second is handled politely, without an error."],
    expected="The first sign-up is confirmed, and the second is handled politely.",
))

# ================================================================== MEMBER · VISUAL FLOW

T.append(task(
    "Home feed on a computer and a phone", M, "/home", "high", WHO_MEMBER, LOGIN,
    [
        "Look at Feed from top to bottom: the greeting (\"Good morning\" and your name), any first-step cards, the box to post, new members, Asks and Offers, and \"Coming up\".",
        "Open Feed on a phone too. Check the bottom bar and the round black plus button in the corner.",
    ],
    VISUAL_LOOK,
    expected="Everything is tidy and readable, cards line up, nothing hides behind the bottom bar on a phone, and the page looks finished.",
))

T.append(task(
    "Sidebar, sections and the top bar", M, "/home", "normal", WHO_MEMBER + " Use a computer.", LOGIN,
    [
        "In the left sidebar, open and close each section: \"Your Village\", \"Your groups\", \"Work\", \"Media\" and \"You\".",
        "Click the button at the far left of the top bar (a square with a line). The sidebar hides. Click it again to bring it back.",
        "Press the / key on your keyboard. Your typing should go into the search bar at the top. Search for any word and press Enter.",
        "Click the bell at the top right.",
    ],
    ["Whether it is obvious which sections hold more pages.", "Whether hiding and showing the sidebar is smooth.", "Whether the / key works."],
    expected="Closed sections show a count and an arrow, opening and closing is smooth, and the search bar takes typing from the / key.",
))

T.append(task(
    "For you, all three tabs", M, "/for-you", "normal", WHO_MEMBER,
    LOGIN + ["In the sidebar under \"Home\", click \"For you\"."],
    [
        "Read the top panel: what it matched you on, and three counts.",
        "Look at each tab: \"People\" (cards with the reason each person was suggested), \"Openings\" (a board of Asks, market questions, events, Pods and jobs) and \"How it works\".",
        "Repeat on a phone.",
    ],
    VISUAL_LOOK + ["Whether each tab looks designed rather than empty."],
    expected="Each tab looks finished: people as cards with reasons, openings as a board, and the explanation in three steps.",
))

T.append(task(
    "Messages on a computer and a phone", M, "/messages", "high",
    WHO_MEMBER + " Your account needs at least one conversation (send one message to another tester first if not).",
    LOGIN + ["In the sidebar under \"Home\", click \"Messages\"."],
    [
        "On a computer: your conversations are on the left and the open chat on the right. Click a conversation.",
        "Scroll through the chat. Look at the bubbles, the day labels (\"Today\", \"Yesterday\"), the times and the \"Seen\" mark.",
        "At the top of the chat is the person's name and a button with their name on it (for example \"Kristiane's profile\"). Click it.",
        "On a phone: open Messages, tap a conversation, then tap the back arrow at the top left.",
    ],
    VISUAL_LOOK + ["Whether it looks and feels like a modern chat app."],
    expected="Conversations on the left, the chat on the right, bubbles grouped by person with day labels, the typing box docked at the bottom, and the profile button named after the person.",
))

T.append(task(
    "Your Village pages", M, "/my-village", "normal", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Your Village\"."],
    [
        "Open each page in that section: \"Ask & Offer\", \"Members\", \"Circles\", \"Announcements\", \"Events\", \"Resources\".",
        "Do the same on a phone through \"More\".",
    ],
    VISUAL_LOOK + ["Whether empty pages say so in a friendly way."],
    expected="Each page is clear, lists line up, and empty pages say so politely.",
))

T.append(task(
    "Work and Media pages", M, "/businesses", "normal", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Work\" and then \"Media\"."],
    [
        "Under \"Work\", open \"Businesses\", \"Jobs and freelance\", \"Learning\" and \"Explore markets\". Open one item in each.",
        "Under \"Media\", open \"Stories\" and \"Watch and Listen\". Open one item in each.",
        "Photographs are on the phone \"More\" page, under Media.",
    ],
    VISUAL_LOOK,
    expected="Every page has a clear heading, pictures load, and detail pages look finished.",
))

T.append(task(
    "Settings and your own profile", M, "/settings", "normal", WHO_MEMBER,
    LOGIN + ["At the bottom of the sidebar, click the gear. Later, click your name (\"View profile\")."],
    [
        "In Settings, click each tab: \"Account\", \"Profile\", \"Membership\", \"Notifications\", \"Privacy\".",
        "Click your name at the bottom of the sidebar to see your profile as others see it.",
    ],
    VISUAL_LOOK,
    expected="Tabs switch cleanly, forms line up, and your profile looks the way other members would see it.",
))

# ================================================================== MEMBER · FUNCTIONALITY

T.append(task(
    "First steps on Home: where you take part, and your introduction", MF, "/home", "high",
    WHO_MEMBER + " A newly approved member who has not done these two steps yet. (A Local Admin tester can approve a TEST application for you, see \"Review invitation requests\".)",
    LOGIN,
    [
        "On Feed, find the card \"Where do you take part?\". Choose one of the three: your city only, your city and Global, or Global only. Press \"Save\".",
        "Find the row \"Say hello to\" your Village. Press \"Edit first\", change the title and text, and press \"Post your introduction\".",
        "In the sidebar under \"Your Village\", open \"Ask & Offer\" and find your introduction.",
        "Go to Settings, \"Membership\" tab, and change where you take part under \"Where you take part\".",
    ],
    ["Whether each card disappears once done.", "Whether your introduction appears in your Village.", "Whether the choice can be changed in Settings."],
    expected="Saving the choice removes that card, the introduction appears in Ask & Offer, and the choice can be changed in Settings.",
))

T.append(task(
    "Edit your profile and photo", MF, "/settings", "high", WHO_MEMBER,
    LOGIN + ["At the bottom of the sidebar, click the gear to open Settings, then the \"Profile\" tab."],
    [
        "Change \"Headline\", \"Business\", \"Industry\", \"What you can help with\" and \"What you are looking for\". Save.",
        "Under \"Photograph\", press \"Choose a picture\" and pick a photo. Then press \"Replace\" and pick another.",
        "Click your name at the bottom of the sidebar to see your profile.",
    ],
    ["Whether every change shows on your profile.", "Whether the new photo appears in the sidebar and on your profile."],
    expected="Every change shows on your profile straight away, and the new photo appears in the sidebar and on your profile.",
))

T.append(task(
    "Post an Ask, then an Offer", MF, "/village/new", "high", WHO_MEMBER,
    LOGIN + ["Press the dark \"Post an Ask or Offer\" button at the top right."],
    [
        TEST_NAMES,
        "At the top, keep \"Ask\" selected. Type a \"Title\" and \"The detail\". Under \"What is it about?\" pick a topic. Under \"Who should see it?\" pick your Village only. Watch the preview on the right change as you type. Press \"Post your Ask\".",
        "Press \"Post an Ask or Offer\" again. Switch to \"Offer\", fill it in, choose \"Every Village\", and press \"Post your Offer\".",
        "In the sidebar under \"Your Village\", open \"Ask & Offer\" and find both.",
    ],
    ["Whether the preview matches what you type.", "Whether both posts appear with the right label (Ask or Offer) and reach."],
    expected="The preview matches what is typed, and both posts appear with the right label, topic and reach.",
))

T.append(task(
    "Reply to an Ask, put people in touch, and mark it sorted", MF, "/my-village", "normal",
    WHO_MEMBER + " You need two members in the same Village (two testers, or two accounts).",
    LOGIN + ["In the sidebar under \"Your Village\", click \"Ask & Offer\"."],
    [
        "As the first member, open the other member's TEST Ask. Type \"Your reply\". Under \"Put them in touch with somebody\", tick up to three people. Send.",
        "As the second member, open your Ask and read the reply.",
        "Still as the second member, use \"Mark as sorted\". Fill in \"Who helped, and how it turned out\" and save.",
    ],
    ["Whether the reply shows.", "Whether the people you named get a notification (the bell).", "Whether the Ask is clearly marked as sorted."],
    expected="The reply shows, the named people are notified, and a sorted Ask is clearly marked.",
))

T.append(task(
    "Send a message and get alerted", MF, "/messages", "high",
    WHO_MEMBER + " You need two members, ideally each on their own device (one on a computer, one on a phone).",
    LOGIN + ["In the sidebar under \"Home\", click \"Messages\"."],
    [
        "Both of you: turn on alerts. In Messages, a green bar says \"Hear a tone and get a notification when someone writes\". Press \"Turn on\" and allow notifications when the browser asks. (Or Settings, \"Notifications\" tab, \"Message alerts on this device\", \"Turn on\".)",
        "To start a conversation: open \"Directory\", find the other tester, open their profile and press \"Message\". (Someone in another Village shows a request to connect instead; use a tester in your own Village.)",
        "Send a message. Press Enter to send; hold Shift and press Enter for a new line.",
        "The other person checks three situations: with Messages open, with the tab in the background, and with the browser closed.",
    ],
    [
        "With the app open: a short tone and a dark pop-up at the corner with a \"Reply\" button.",
        "With the tab in the background or the app closed: a notification from your device.",
        "Whether the message appears without reloading the page.",
        "Whether \"Seen\" appears under your message once the other person reads it.",
    ],
    ["Say which devices and browsers you used, and which of the three situations worked."],
    expected="The message arrives without reloading, the tone plays, the pop-up and the device notification both open the right chat, and \"Seen\" appears once it is read.",
))

T.append(task(
    "Message alerts on an iPhone", MF, "/messages", "normal", WHO_MEMBER + " Use an iPhone.",
    [f"On the iPhone, open Safari and go to {SITE}/login, then sign in."],
    [
        "Open Messages. The bar at the top says to add ExpatPreneurs to the Home Screen.",
        "In Safari, tap the Share button (a square with an arrow), then \"Add to Home Screen\", then \"Add\".",
        "Close Safari. Open ExpatPreneurs from the new icon on your Home Screen and sign in if asked.",
        "Open Messages and press \"Turn on\". Allow notifications.",
        "Lock the phone and ask another tester to send you a message.",
    ],
    ["Whether the notification arrives on the lock screen.", "Whether tapping it opens the right chat."],
    ["Your iPhone model and iOS version (Settings, General, About)."],
    expected="After adding to the Home Screen, alerts can be turned on, and a message arrives as a notification that opens the chat.",
))

T.append(task(
    "Notifications bell", MF, "/notifications", "normal",
    WHO_MEMBER + " Your account needs some activity first (a reply or a message from another tester).",
    LOGIN,
    [
        "Look at the bell at the top right. A dot means something is unread.",
        "Click the bell. The Notifications page opens.",
        "Click one notification.",
        "Come back to Notifications.",
    ],
    ["Whether the dot shows when something is new.", "Whether each notification opens the right page.", "Whether opened ones stop looking new."],
    expected="The dot shows when something is unread, each notification opens the right page, and read ones stop showing as new.",
))

T.append(task(
    "Directory and search", MF, "/directory", "normal", WHO_MEMBER,
    LOGIN + ["In the sidebar under \"Home\", click \"Directory\". Later, click \"Search\"."],
    [
        "In Directory, switch between \"My Village\" and \"Every Village\".",
        "Type a name in \"Name, business or industry\".",
        "Open \"Search\" from the sidebar. Before typing, look at what it shows (\"Fresh in the network\").",
        "Search for a member, a business, an event and a job, one at a time, and open a result each time.",
    ],
    ["Whether people appear as expected.", "Whether each result opens the right page."],
    expected="Members appear as expected, search finds people and things by name, and each result opens the right page.",
))

T.append(task(
    "Register for a members event, cancel, and the waiting list", MF, "/events", "high", WHO_MEMBER,
    LOGIN + ["In the sidebar under \"Your Village\", click \"Events\"."],
    [
        "Before you start: there must be a members event coming up. If there is none, choose \"Blocked\"; the Local Admin tester creates events.",
        "Open an event and press \"Register\". Note what the page says (\"You are registered\", or \"Waiting for the host\" if the host approves each person).",
        "Press \"Cancel my place\".",
        "On a full event (ask the Local Admin tester to make one with a capacity of 1), press \"Join the waiting list\", then \"Leave the waiting list\".",
        "Back on the Events page, use \"Add to my calendar\" to subscribe to your calendar feed.",
    ],
    ["Whether the page updates straight away after each button.", "Whether your calendar shows the events."],
    expected="Registering and cancelling update the page straight away, a full event offers the waiting list, and the calendar feed adds your events.",
))

T.append(task(
    "Join a live room", MF, "/live", "normal",
    WHO_MEMBER + " A Local Admin tester must be running a live session at the same time (see \"Schedule and host a live room\"). Agree a time with them.",
    LOGIN + ["Open \"More\" (phone) or go to " + SITE + "/live. The page is called \"Live rooms\"."],
    [
        "Find the session under \"Happening now\" and open it.",
        "If it has a lobby, press \"Knock on the door\" and wait. Otherwise press \"Join the room\".",
        "Once in, allow the camera and microphone. Turn each off and on.",
        "Use the chat, raise your hand, and type a question under \"Ask something\".",
        "Press \"Leave the room\".",
    ],
    ["Whether the host lets you in.", "Whether sound and video work both ways.", "Whether your question reaches the host."],
    expected="You are let in, sound and video work, chat and questions reach the host, and leaving works cleanly.",
))

T.append(task(
    "Ask to join an Industry Group, then leave it", MF, "/groups", "low", WHO_MEMBER + " Joining needs Village Membership. You need a second tester who leads a TEST Industry Group (the Global team names the lead), or the Global team to accept for you.",
    LOGIN + ["In the sidebar, open \"Your groups\" and click \"Industry Groups\"."],
    [
        "Open the TEST group and press \"Ask to join\". Write a line for the lead and press \"Send the request\".",
        "Check the page now says \"You asked to join\". Press \"Withdraw\", then ask again.",
        "Wait for the lead to accept (you get a notification). Open the group again and find yourself in its members.",
        "Press \"Leave the Group\".",
    ],
    ["Whether asking, withdrawing and asking again all work.", "Whether the notification arrives when the lead answers.", "What happens if your account does not have Village Membership."],
    expected="You ask, can withdraw and ask again, are told when the lead accepts, then appear in the members and can leave. Without Village Membership, the page explains why.",
))

T.append(task(
    "Propose a Pod, then ask to join one", MF, "/pods/propose", "low", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Your groups\" and click \"Pods\"."],
    [
        "Press \"Propose a Pod\".",
        "Fill in \"What would you call it?\" (start with TEST), \"What is it for?\", \"How often would you meet?\" and \"When would it end?\". Press \"Propose it\".",
        "Back on Pods, check that no Pod shows a Village: each says \"Every Village\".",
        "Open a Pod that is forming and press \"Ask to join\", then \"Send the request\".",
    ],
    ["Whether your proposal is received.", "Whether the Pod page then says you asked, and the Pods list shows \"You asked to join\".", "Whether a full Pod says \"This Pod is full\" instead of offering to ask."],
    expected="The proposal waits for the Global team, and asking to join a Pod leaves a request for its lead rather than putting you straight in.",
))

T.append(task(
    "List your business", MF, "/businesses/new", "normal", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Work\" and click \"Businesses\"."],
    [
        "Press \"Add your business\" at the top right.",
        "Fill in \"Logo or a photograph\", \"Name\" (start with TEST), \"One line\", \"Industry\", \"Started\", \"What it does\" and the rest. Tick \"Show it on the public site\". Save.",
        "Open your listing from Businesses. Then edit it (the same button now says you have a listing).",
        "Open a private window and check the public Businesses page shows it. Then untick \"Show it on the public site\" and check it disappears there.",
    ],
    ["Whether the photo and details show.", "Whether the public switch controls what visitors see."],
    expected="The listing shows with its photo and details, edits save, and the public switch controls whether visitors see it.",
))

T.append(task(
    "Post a job and close it", MF, "/jobs/new", "low", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Work\" and click \"Jobs and freelance\"."],
    [
        "Press \"Post something\".",
        "Under \"What are you looking for?\" choose \"Someone to hire\". Fill in \"Title\" (start with TEST), \"Which business?\", \"Where\", \"Pay\", \"Who should see it?\", \"The detail\" and \"How should people get in touch?\". Press \"Post\".",
        "Open your job. Under \"When it is done\", press \"Filled it\" (or \"Close it\").",
    ],
    ["Whether the job appears with the right details.", "Whether it leaves the open list once closed."],
    expected="The job appears with the right details and leaves the open list once closed.",
))

T.append(task(
    "Market pathways and market questions", MF, "/markets", "low", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Work\" and click \"Explore markets\"."],
    [
        "If pathways are listed, open one and tick \"Done\" on a step. Reload the page and check it is still ticked. If the page says \"None published yet\", go to the next step.",
        "Press \"Go to Market Exploration\".",
        "Fill in \"What are you looking for?\" (start with TEST), \"Country\", \"Industry\" and \"How far along are you?\". Press \"Post\".",
        "Open your question. Under \"What came of it?\", press \"Close this\".",
    ],
    ["Whether ticked steps are remembered.", "Whether a market question can be posted and closed."],
    expected="Ticked steps are remembered, and a market question can be posted and closed.",
))

T.append(task(
    "Take a course to the end", MF, "/learning", "normal", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Work\" and click \"Learning\"."],
    [
        "Before you start: there must be a course open to members. If \"Nothing published yet.\" shows, choose \"Blocked\".",
        "Open a course and press \"Start the course\".",
        "Open each lesson. Watch a video, open a PDF if there is one, and press \"Mark as done\".",
        "On a quiz lesson, answer and press \"Check my answers\".",
        "At the end, write \"Your review\" and press \"Post review\".",
        "Open your certificate and copy its link into a private window.",
    ],
    ["Whether progress is saved when you come back.", "Whether the quiz marks your answers.", "Whether the certificate link opens for someone signed out."],
    expected="Progress is saved, the quiz marks answers, and a certificate is issued with a link that opens for anyone.",
))

T.append(task(
    "Suggest a resource and a story", MF, "/library", "low", WHO_MEMBER,
    LOGIN + ["In the sidebar, open \"Your Village\" and click \"Resources\". Later, open \"Media\" and click \"Stories\"."],
    [
        "On Resources, find \"Suggest a resource\". Fill in \"Title\" (start with TEST), \"What is it\", \"Link\" and \"What it helps with\". Press \"Send to your Local Admins\".",
        "On Stories, press \"Suggest a story\". Fill in \"What is the story?\" (start with TEST) and \"Who is it about?\". Press \"Send it to the team\".",
    ],
    ["Whether both are received with a confirmation."],
    expected="Both are received. The resource waits for the Local Admins before others see it.",
))

T.append(task(
    "Put up a photograph", MF, "/photos", "low", WHO_MEMBER + " Have a photo from a real gathering ready.",
    LOGIN + ["On a phone, tap \"More\", then under Media tap \"Photographs\". On a computer, go to " + SITE + "/photos."],
    [
        "Press \"Add a photograph\", pick the photo, write \"A line about it\" (start with TEST), and press \"Add it\".",
        "Switch between \"My Village\" and \"Everywhere\".",
        "Press \"Take it down\" on your TEST photo.",
    ],
    ["Whether the photo uploads and appears in the right place.", "Whether taking it down removes it."],
    expected="The photo uploads, appears in the right place, and can be taken down.",
))

T.append(task(
    "Privacy switches do what they say", MF, "/settings", "normal",
    WHO_MEMBER + " Ideally a second tester in another Village to look for you.",
    LOGIN + ["At the bottom of the sidebar, click the gear, then the \"Privacy\" tab."],
    [
        "Turn off \"Show my public profile on the website\" and save. In a private window, open the public Members page (footer, \"Explore\", \"Members\") and check you are not listed.",
        "Turn off \"Let members in other Villages find me\". Ask the other tester to look for you in Directory under \"Every Village\".",
        "Turn both back on and check again.",
    ],
    ["Whether each switch hides you in the place it names, and shows you again when turned back on."],
    expected="Turning a switch off hides you in that place, and turning it back on shows you again.",
))

T.append(task(
    "Report a post or a person", MF, "/my-village", "low", WHO_MEMBER,
    LOGIN + ["In the sidebar under \"Your Village\", click \"Ask & Offer\"."],
    [
        "Open any TEST Ask and press \"Report\" (at the bottom of the post).",
        "Fill in \"What happened?\" starting with TEST, and press \"Send it\".",
        "Also open a member's profile and press the small flag at the top (it says \"Report\" when you point at it).",
    ],
    ["Whether the report sends privately with a confirmation."],
    expected="The report sends privately with a confirmation, and the Local Admins see it under Reports.",
))

T.append(task(
    "Ask to move to another Village", MF, "/settings", "low",
    WHO_MEMBER + " Tell the Local Admin tester first that this is a test.",
    LOGIN + ["At the bottom of the sidebar, click the gear, then the \"Membership\" tab."],
    [
        "Under \"Your Village\", press \"Request a transfer to another Village\". A page called \"Moving city\" opens.",
        "Under \"Where are you going?\" choose a Village, fill in \"When?\", and write \"Anything they should know?\" starting with TEST. Press \"Ask to transfer\".",
    ],
    ["What the page says after sending."],
    expected="The request is received, and both Villages' admins see it under Moves.",
))

# ================================================================== LOCAL ADMIN · VISUAL FLOW

T.append(task(
    "Admin overview on a computer and a phone", L, "/admin", "high", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"People\", click \"Overview\"."],
    [
        "Read the \"To do\" list and \"How the Village is doing this month\".",
        "Open every page in the sidebar once.",
        "Open Overview on a phone.",
    ],
    VISUAL_LOOK + ["Whether the \"To do\" list makes sense."],
    expected="Every page opens and looks designed and consistent, and the overview's to-do list makes sense.",
))

T.append(task(
    "Members list and one member's page", L, "/admin/members", "normal", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"People\", click \"Members\"."],
    [
        "Use each filter under the search box: \"All\", \"Still onboarding\", \"Not in a Circle\", \"Paid\".",
        "Click a member. Read the top card (name, status, Village, Circle, plan, roles), the band saying whether the member side is open or closed, \"Contact\", \"About them\", and the \"Membership\" form on the right.",
    ],
    VISUAL_LOOK + ["Whether the member page only lists what they filled in."],
    expected="The page shows the member's status, Circle, plan and roles plainly, and only lists what they filled in.",
))

T.append(task(
    "Event pages for admins", L, "/admin/events", "normal", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"What is on\", click \"Events\"."],
    [
        "Press \"Create an event\". Click through the tabs at the top: \"The event\", \"Where\", \"Who\", \"Tickets\", \"Reminders\". Do not save.",
        "Go back and open an existing event to see its admin page.",
    ],
    VISUAL_LOOK + ["Whether the tabbed steps are clear.", "Whether the event page's counts and actions are easy to find."],
    expected="The form moves through clear tabbed steps, rows line up, and the event page shows counts and actions clearly.",
))

T.append(task(
    "Insight and Village settings pages", L, "/admin/insight", "low", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"Listening\", click \"Insight\", then \"Village settings\"."],
    ["Read each figure on Insight.", "Read Village settings without changing anything."],
    VISUAL_LOOK + ["Whether each figure is labelled in plain words."],
    expected="Figures are labelled in plain words, and the settings page is tidy.",
))

# ================================================================== LOCAL ADMIN · FUNCTIONALITY

T.append(task(
    "Review invitation requests", LF, "/admin/applications", "high", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"People\", click \"Invitation requests\"."],
    [
        "Before you start: you need TEST applications. The visitor tester sends them in \"Apply for an invitation\".",
        "Open a TEST application and read \"What they told us\".",
        "Approve it: in the \"Approve\" panel, choose a Circle under \"Place in a Circle\" and press \"Approve and send the invitation\".",
        "Open a second TEST application. In \"Waitlist\", press \"Move to the waitlist\".",
        "Open a third. In \"Do not recommend\", write a \"Reason\" starting with TEST and press \"Record the decision\".",
        "Ask the applicants what they were told (on the status page and by email).",
    ],
    ["Whether each decision saves.", "Whether the applicant is told the decision but never the reason.", "Whether the approved person gets a link to join."],
    expected="Each decision is saved, the applicant is told the decision (never the reason), and the approved person gets an email with a link to join.",
))

T.append(task(
    "Approved applicant finishes joining", LF, "/admin/members", "high",
    WHO_ADMIN + " You need two people: the TEST applicant you approved (with access to their email), and you as Local Admin.",
    TO_ADMIN + ["In the sidebar under \"People\", click \"Members\"."],
    [
        "The applicant opens the invitation email and follows the link.",
        "They set a password and fill in the welcome profile, then save.",
        "You open Members, find them, and check their status, Circle and the open or closed band.",
        "Open \"WhatsApp sync\" and check there is a task to add them to the Circle group.",
    ],
    ["Whether they become an active member.", "Whether they are placed in a Circle.", "Whether a WhatsApp task appears."],
    expected="The person becomes an active member, is placed in a Circle with room, and a WhatsApp task appears.",
))

T.append(task(
    "Change a member's Circle, status and plan", LF, "/admin/members", "normal",
    WHO_ADMIN + " Work only on a TEST member.",
    TO_ADMIN + ["In the sidebar under \"People\", click \"Members\" and open a TEST member."],
    [
        "In the \"Membership\" form, change \"Circle\" and press \"Save\".",
        "Tick \"Complimentary membership\", write a reason under \"Why\" starting with TEST, and press \"Save\".",
        "Open \"WhatsApp sync\" and find the task for the move.",
        "Put the member back as they were.",
    ],
    ["Whether \"Saved.\" appears.", "Whether the open or closed band changes.", "Whether a WhatsApp task is raised."],
    expected="Changes save with a confirmation, the open or closed band updates, and a WhatsApp task is raised for the move.",
))

T.append(task(
    "Open and edit a Circle", LF, "/admin/circles", "normal", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"People\", click \"Circles\"."],
    [
        "Press \"Open a Circle\". Fill in \"Name\" (start with TEST) and \"WhatsApp group link\", and press \"Save\".",
        "Find it in the list and change its name.",
    ],
    ["Whether it shows 50 places.", "Whether the WhatsApp link is marked as linked."],
    expected="The Circle appears with 50 places and \"WhatsApp group linked\", and the edit saves.",
))

T.append(task(
    "Create an event through every step", LF, "/admin/events/new", "high", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"What is on\", click \"Events\", then press \"Create an event\"."],
    [
        TEST_NAMES,
        "Leave the title empty and press \"Publish event\". Note which tab opens and what it points at.",
        "Tab \"The event\": title, date, start and end time, time zone, cover image and description. Under the repeat option choose \"Every week\" and set \"Number of dates\" to 3.",
        "Tab \"Where\": choose \"In person\", fill in the venue and \"Full address\".",
        "Tab \"Who\": choose \"Public\" so visitors can register, and tick \"Approve each registration\".",
        "Tab \"Tickets\": set \"Capacity\" to 2 (so the waiting list can be tested).",
        "Tab \"Reminders\": tick \"The day before\" and \"One hour before\".",
        "Press \"Publish event\". Open the event's public page from \"See the public page\".",
    ],
    ["Whether a missing field opens the right tab.", "Whether three dated events are created.", "Whether the public page shows what you set."],
    ["Copy the event's public address into your report so other testers can use it."],
    expected="A missing field opens the right tab, the event publishes, three dated events are created, and the public page shows what you set.",
))

T.append(task(
    "Run an event: approve, check in, message, invite, call off", LF, "/admin/events", "high",
    WHO_ADMIN + " Use your TEST event, after a member tester has registered for it.",
    TO_ADMIN + ["In the sidebar under \"What is on\", click \"Events\" and open your TEST event."],
    [
        "Under \"Guest list\", find the person \"Waiting for approval\" and press \"Approve\" (or \"Decline\").",
        "Press \"Check in\" next to them.",
        "Under \"Talk to your guests\", choose \"To\" = \"Everyone going\", fill in \"Subject\" and \"Message\" (start with TEST), and press \"Send\".",
        "Under \"Invite people\", type an email in \"Email addresses\" and press \"Send invitations\".",
        "Open the event's edit form, go to the \"Status\" tab, choose \"Called off\" and save.",
    ],
    ["Whether the counts at the top update after each step.", "Whether guests receive the message and the cancellation."],
    expected="Counts update after each step, guests receive the message, and calling it off tells everyone.",
))

T.append(task(
    "Schedule and host a live room", LF, "/admin/live/new", "normal",
    WHO_ADMIN + " Agree a time with a member tester who will join (see \"Join a live room\").",
    TO_ADMIN + ["In the sidebar under \"What is on\", click \"Live rooms\", then press \"Schedule a session\"."],
    [
        TEST_NAMES,
        "Tab \"The session\": title, date, start and end time. Tab \"Who can come in\": \"Members only\". Tab \"The room\": keep \"Use a lobby\" on. Press \"Schedule the session\".",
        "At the agreed time, go to Live rooms, press \"Open the room\" on your session, then press the button to go in. Going in opens it for everyone.",
        "When the member knocks, let them in from \"Waiting to be let in\".",
        "Make them \"Co-host\" from the people list.",
        "Press \"Make tables\", then \"Send them to the tables\", then \"Call everyone back\".",
        "Answer their question under \"Questions\". When you are done, press \"Leave the room\".",
        "Thirty minutes after the end time you set, open the session again. It should say \"This session has finished.\"",
    ],
    ["Whether each button does what it says, for you and for the member."],
    expected="The room opens on time, the lobby works, roles change, tables open and close, and the session shows as finished thirty minutes after its end time.",
))

T.append(task(
    "Send a Village announcement", LF, "/admin/announcements", "normal", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"What is on\", click \"Announcements\"."],
    [
        "Under \"Write one\", fill in \"Title\" (start with TEST) and \"Message\", and press \"Send\".",
        "Try to send a second one straight away.",
        "Ask a member tester whether they got it (in the bell, and by email).",
    ],
    ["Whether the first sends.", "Whether the second is refused with a clear reason (one a week)."],
    expected="The first goes to the whole Village; a second in the same week is refused with a clear reason.",
))

T.append(task(
    "Add people already in the community", LF, "/admin/re-enrolment", "normal",
    WHO_ADMIN + " Have an email address you can open.",
    TO_ADMIN + ["In the sidebar under \"People\", click \"Add someone\"."],
    [
        "Under \"Start with a list\", in \"Paste the list\", type one line: a name starting with TEST, then your email. Press \"Add to the list\".",
        "Find the person in the list below and check their state.",
        "Open the email they were sent and follow the link.",
        "Back on the page, try \"Mark reminded\" and \"Make complimentary\" on the TEST person.",
    ],
    ["Whether the person appears on the list.", "Whether the email arrives and its link opens a welcome."],
    expected="The person is added, the email arrives, and its link opens a welcome that does not ask them to apply.",
))

T.append(task(
    "WhatsApp sync, Moves and Member care", LF, "/admin/whatsapp", "low", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"People\", click \"WhatsApp sync\", then \"Moves\", then \"Member care\"."],
    [
        "In WhatsApp sync, under \"To do\", press \"Done\" on a TEST task. Check it moves to \"Done recently\".",
        "In Moves, read any request.",
        "In Member care, read each list (\"Gone quiet\", \"Waiting on an answer\").",
    ],
    ["Whether \"Done\" moves the task.", "Whether each list makes sense."],
    expected="Done tasks leave the to-do list, moves show both Villages, and the Member care lists make sense.",
))

T.append(task(
    "Suggest a leader to the Global team", LF, "/admin/leadership", "low", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"People\", click \"Leadership\"."],
    [
        "Under \"Put somebody forward\", choose a TEST member under \"Member\", a role under \"Could become\", write \"Why\" starting with TEST, and press \"Suggest to Global\".",
    ],
    ["Whether it shows under \"Put forward\"."],
    expected="The suggestion is saved and the Global team can see it.",
))

T.append(task(
    "Approve a resource and handle a report", LF, "/admin/resources", "normal",
    WHO_ADMIN + " Do this after member testers have sent a TEST resource and a TEST report.",
    TO_ADMIN + ["In the sidebar under \"What there is to read\", click \"Resources\". Later, under \"Listening\", click \"Reports\", then \"Suggestion box\"."],
    [
        "In Resources, under \"Suggested by members\", press \"Add to the library\" on the TEST resource.",
        "In Reports, open the TEST report. Write \"What you did\", choose \"Handled here\", and press \"Save\".",
        "Read the Suggestion box.",
    ],
    ["Whether the resource becomes visible to members.", "Whether the report moves to \"Settled\"."],
    expected="The resource becomes visible to members, the report is marked handled, and suggestions are readable.",
))

T.append(task(
    "Propose a partnered event", LF, "/admin/partners", "low", WHO_ADMIN,
    TO_ADMIN + ["In the sidebar under \"What is on\", click \"Partnered events\"."],
    [
        "Under \"Propose a partner\", fill in \"Partner\" (start with TEST), \"The event\", \"What members get\" and \"What the partner gets\". Press \"Send it to Global\".",
    ],
    ["Whether it shows under \"What you have proposed\"."],
    expected="The proposal waits for the Global team, and nothing is promised to the partner yet.",
))

T.append(task(
    "Change Village settings", LF, "/admin/settings", "low", WHO_ADMIN + " Tell the Global team first.",
    TO_ADMIN + ["In the sidebar under \"Listening\", click \"Village settings\"."],
    [
        "Change \"Village description\" slightly and save.",
        "In a private window, open the public page of your Village and check the change.",
        "Put it back as it was.",
        "Under \"Write to the Global team\", send a short TEST message.",
    ],
    ["Whether the change shows on the public Village page.", "Whether the message to the Global team sends."],
    expected="The change saves and shows on the public Village page, then reverts cleanly, and the message reaches the Global team.",
))

# ================================================================== GLOBAL ADMIN · VISUAL FLOW

T.append(task(
    "Global overview on a computer and a phone", G, "/global", "high", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar under \"Network\", click \"Overview\"."],
    ["Read the overview.", "Open every page in the sidebar once, opening the closed sections.", "Open the overview on a phone and use the bottom bar."],
    VISUAL_LOOK + ["Any link that jumps you into the Local Admin workspace."],
    expected="Every page opens, looks designed and consistent, and stays inside the Global workspace.",
))

T.append(task(
    "Content tools: Pages, Wording and Menus", G, "/global/content", "normal", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar, open \"Content\" and click \"Pages\", then \"Wording\", then \"Menus\"."],
    ["Look around each without saving anything."],
    VISUAL_LOOK + ["Whether it is obvious what each tool changes on the public site."],
    expected="The tools are clear to read and it is obvious what each one changes.",
))

T.append(task(
    "Analytics, Network intelligence and Audit log", G, "/global/reporting", "normal", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar, open \"Insight\" and click \"Analytics\", then \"Network intelligence\", then \"Audit log\"."],
    ["Read each page."],
    VISUAL_LOOK + ["Whether figures are labelled.", "Whether the audit log reads in plain words, with no database codes."],
    expected="Figures are labelled, Villages compare side by side, and the audit log reads in plain words.",
))

# ================================================================== GLOBAL ADMIN · FUNCTIONALITY

T.append(task(
    "Give and end roles", GF, "/global/members", "high", WHO_GLOBAL + " Work on a TEST member.",
    TO_GLOBAL + ["In the sidebar under \"Network\", click \"Members and roles\", and open a TEST member."],
    [
        "In the \"Roles\" panel, under \"Give a role\", choose \"Educator\" and press \"Give the role\".",
        "Do the same with \"Tester\".",
        "Ask the member to check: the \"ExpatPreneurs\" box at the top of their sidebar now lists \"Educator\", and \"You\" in their sidebar lists \"Testing\".",
        "Press \"End\" next to each role.",
        "Open \"Permissions\" and the \"Audit log\" (under \"Insight\") and find these changes.",
    ],
    ["Whether roles show on the member's page.", "Whether the member's access changes straight away.", "Whether each change is in the audit log."],
    expected="Roles appear on the member's page and open the right workspace or link, ending them removes access, and each step is in the audit log.",
))

T.append(task(
    "Open a Village and change its status", GF, "/global/villages", "normal", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar under \"Network\", click \"Villages\"."],
    [
        "Press \"New Village\". Fill in \"Name\" (start with TEST), \"Country\", \"Time zone\" and \"Status\" = \"Being explored\". Press \"Open a Village\".",
        "In a private window, open the public Villages page and find it.",
        "Change its status to \"Launching\", check again, then \"Archived\".",
    ],
    ["Whether each status shows correctly on the public page.", "Whether archiving removes it."],
    expected="Each status shows correctly on the public page, and archiving removes it from view.",
))

T.append(task(
    "Groups and Pods", GF, "/global/groups", "normal",
    WHO_GLOBAL + " Do this after a member tester has proposed a TEST Pod.",
    TO_GLOBAL + ["In the sidebar under \"Network\", click \"Groups and Pods\". Later, click \"Requests\"."],
    [
        "Under \"Industry Groups\", press \"New Industry Group\". Fill in \"Name\" (start with TEST), \"Industry\", \"What it is for\" and save.",
        "Open \"Requests\". Under \"Pods proposed\", find the TEST Pod and press \"Make the Pod\".",
        "Back in Groups and Pods, check the Pod is listed with the proposer as \"Lead\".",
    ],
    ["Whether the group appears for members.", "Whether the Pod is made with the right lead."],
    expected="The group appears for members, and the Pod is made with its proposer as lead.",
))

T.append(task(
    "Requests, moderation and suggestions", GF, "/global/requests", "normal",
    WHO_GLOBAL + " Do this after other testers have sent TEST contact messages and reports.",
    TO_GLOBAL + ["In the sidebar under \"Network\", click \"Requests\", then \"Moderation\", then \"Suggestions\"."],
    [
        "In Requests, under \"From the contact page\", open a TEST message, write \"A note\" and press \"Mark answered\".",
        "In Moderation, read the reports and their state.",
        "Read Suggestions.",
    ],
    ["Whether every TEST item from other testers is there.", "Whether handling one updates its state."],
    expected="Every TEST item is there, and handling it updates its state.",
))

T.append(task(
    "Edit wording and a menu, and see it on the site", GF, "/global/wording", "normal", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar, open \"Content\" and click \"Wording\". Later, click \"Menus\"."],
    [
        "In Wording, click a page in the list (for example \"Discover\"). Under \"Lines you can edit\", add the word TEST to one heading. Press \"Save wording\".",
        "In Menus, scroll to the group called \"Footer, Company\". For the \"Contact\" link, add TEST to \"What it says\". Press \"Save this menu\" for that group.",
        "In a private window, check both on the public site.",
        "Put both back and save again.",
    ],
    ["Whether both changes show on the public site.", "Whether putting them back works."],
    expected="Changes show on the public site within a minute and revert cleanly.",
))

T.append(task(
    "Build a page in the page builder", GF, "/global/content", "low",
    WHO_GLOBAL + " Do not publish over a live page. If you do by mistake, press \"Take it back to draft\" at once.",
    TO_GLOBAL + ["In the sidebar, open \"Content\" and click \"Pages\"."],
    [
        "Read \"How this works\" at the bottom of the list: a draft page shows the built-in words; publishing a page shows your blocks instead. Every page is a draft today, so nothing you save as a draft reaches the public site.",
        "Click \"Cookie policy\". Use only this page for the test.",
        "At the bottom, in the drop-down next to \"Add a block\", choose \"Heading\" and press \"Add a block\". Do the same for \"Text\" and then \"Steps\".",
        "Type TEST words into each block.",
        "Each block has a small number box at its top (\"Position on the page\"). Change the number on the last block to 1 to move it to the top.",
        "Press \"Save as draft\". Do not press \"Publish\".",
        "In a private window, open the public Cookies page (footer, \"Company\", \"Cookies\") and check it has not changed.",
        "Back in the builder, tick \"Remove\" on each of your blocks and press \"Save as draft\".",
    ],
    ["Whether blocks add, move and save.", "Whether anything changed on the public site (it should not)."],
    expected="Blocks add, move and save as a draft, and the public site does not change.",
))

T.append(task(
    "Write and publish an article", GF, "/global/media", "normal", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar, open \"Content\" and click \"Articles\"."],
    [
        "Press \"New piece\". Under \"What is it\" choose \"A member story\". Fill in \"Title\" (start with TEST), \"The line under the title\", \"Cover image\", \"Who it is about\", and \"The piece\" with two headings (a line starting with ## and a space makes a heading).",
        "Tick \"Members only\", set \"Status\" to \"Published\" and save. As a member, find it under Stories.",
        "Untick \"Members only\" and save. In a private window, find it on the public Media page.",
        "Set \"Status\" to \"Retired\" and save.",
    ],
    ["Whether it shows to members first, then to visitors.", "Whether retiring removes it."],
    expected="It appears to members first, then to visitors, and disappears when retired.",
))

T.append(task(
    "Add an episode to Watch and Listen", GF, "/admin/media", "normal",
    WHO_GLOBAL + " Have a YouTube link ready.",
    TO_GLOBAL + ["In the sidebar, open \"Content\" and click \"Watch and Listen\". (This page lives in the Local Admin workspace; note whether that is confusing.)"],
    [
        "Under \"Add to Watch and Listen\", choose \"Kind\" = \"Video\", fill in \"Title\" (start with TEST), \"Link\", \"Part of which show\", \"Episode number\" and \"One line about it\". Tick \"Published\". Save.",
        "As a member, open Watch and Listen and the show. Play the episode.",
        "Remove it or untick \"Published\".",
    ],
    ["Whether it appears in the show with its number.", "Whether it plays inside the page."],
    expected="The episode appears in the show with its number and plays inside the page.",
))

T.append(task(
    "Photos and consent", GF, "/global/photos", "low", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar, open \"Content\" and click \"Photos and consent\"."],
    [
        "Read \"Photographs in use\" and \"Due for review\".",
        "Under \"Record a photograph\", fill in \"Which member\", \"Where it appears\", \"Permission\" and \"Review by\" for a TEST record. Press \"Record it\".",
        "Press \"Take it down\" on the TEST record.",
    ],
    ["Whether every photo has a consent state and a review date.", "Whether a record saves and can be taken down."],
    expected="Consent records save, review dates show, and a record can be taken down.",
))

T.append(task(
    "Edit an email and send yourself a test", GF, "/global/emails", "normal", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar, open \"Content\" and click \"Emails\"."],
    [
        "Click \"Application received\" in the list of emails.",
        "Add TEST to the \"Subject\". Watch \"What it looks like\" change. Save.",
        "Press \"Send me a test\" and check your inbox and spam.",
        "Remove TEST from the subject and save again.",
    ],
    ["Whether the preview matches.", "Whether the test email arrives (note the time)."],
    expected="The preview updates as you type, the test email arrives with your change, and putting it back works.",
))

T.append(task(
    "Approve a course from an educator", GF, "/global/learning", "normal",
    WHO_GLOBAL + " You need a tester with the Educator role who has written a TEST course and sent it for review.",
    TO_GLOBAL + ["In the sidebar, open \"Money and marketplaces\" and click \"Educators and courses\"."],
    [
        "Under \"Waiting to be read\", open the TEST course.",
        "Write \"A note for the educator\" and press \"Send it back\".",
        "After the educator changes it and sends it again, press \"Approve it\".",
        "As a member, find it under Learning.",
    ],
    ["Whether the educator sees your note.", "Whether the course only goes live after approval."],
    expected="The educator sees the note, the course goes live only after approval, and members can then find it.",
))

T.append(task(
    "Partnered events and market pathways", GF, "/global/partners", "low",
    WHO_GLOBAL + " Do the first part after a Local Admin tester has proposed a TEST partnered event.",
    TO_GLOBAL + ["In the sidebar, open \"Money and marketplaces\" and click \"Partnered events\". Later, click \"Market pathways\"."],
    [
        "Open the TEST proposal, write \"Conditions\", and press \"Approve with conditions\".",
        "In Market pathways, press \"New pathway\". Fill in \"Title\" (start with TEST), \"Country\", \"One line\" and \"Who can see the steps\". Add two steps with \"Add a step\". Set \"Status\" to \"Published\" and save.",
        "As a member, find the pathway under Explore markets.",
        "Set the pathway to \"Retired\".",
    ],
    ["Whether the Local Admin sees the decision and conditions.", "Whether the pathway appears for members while published."],
    expected="The Local Admin sees the decision and conditions, and the pathway appears for members while published.",
))

T.append(task(
    "City suggestions and nationality limits", GF, "/global/cities", "low", WHO_GLOBAL,
    TO_GLOBAL + ["In the sidebar under \"Network\", click \"City suggestions\", then \"Nationality limits\"."],
    [
        "In City suggestions, find the TEST city the visitor tester suggested.",
        "In Nationality limits, read the settings without changing anything.",
    ],
    ["Whether the suggestion is listed.", "Whether the limits page is clear."],
    expected="The suggestion is listed, and the limits page is clear.",
))

T.append(task(
    "Every decision shows in the audit log", GF, "/global/audit", "normal",
    WHO_GLOBAL + " Do this last, after the other admin tasks.",
    TO_GLOBAL + ["In the sidebar, open \"Insight\" and click \"Audit log\"."],
    [
        "Use the tabs (\"Members\", \"Events\", \"Testing\" and the others) and the search box.",
        "Find the approvals, role changes, event changes and test reviews from this round.",
    ],
    ["Whether each decision is there with who made it and when.", "Whether it reads in plain words."],
    expected="Each decision is there with who made it, when, and what it was about, in plain words.",
))

T.append(task(
    "The tester program itself", GF, "/global/testing", "normal", WHO_GLOBAL + " You need one tester to help.",
    TO_GLOBAL + ["In the sidebar under \"Network\", click \"Testing\"."],
    [
        "On the \"Tasks\" tab, press \"New task\". Write a TEST task, choose \"Chosen testers\" and tick one tester. Press \"Create the task\".",
        "Ask that tester to confirm they see it on their Testing page, and ask another tester to confirm they do not.",
        "When the report arrives under \"Reports\", open it, write a note and press \"Ask for more\". After the tester sends it again, press \"Accept\".",
        "On the \"Testers\" tab, press \"End\" on a TEST tester and ask them to confirm \"Testing\" disappears from their sidebar.",
    ],
    ["Whether only chosen testers see the task.", "Whether the tester is told each decision.", "Whether ending the role removes their access."],
    expected="Only chosen testers see the task, the tester is told each decision, and ending the role removes their access.",
))

# ------------------------------------------------------------------ Educator

T.append(task(
    "Start here: how the Educator workspace is laid out", E, "/educator", "high", WHO_EDU,
    TO_EDU,
    [
        "Read the sidebar. Under \"Educator\": Overview, Learners, Sales, Payouts and Educator profile.",
        "Open \"Overview\". It is called \"Your teaching\" and shows your courses, with \"New course\" at the top right.",
        "Open each of the other pages in turn.",
        "To go back to the member side, use the same \"ExpatPreneurs\" box and choose \"Member space\".",
        "On a phone, the bottom bar shows \"Overview\", \"Learners\", \"Sales\" and \"More\".",
    ],
    [
        "That every page opens and says what it is for.",
        "That switching between \"Educator\" and \"Member space\" works both ways.",
        "Whether \"New course\" is there. If you see a yellow note saying courses are written by Educators, your account does not hold the role yet: send the task back as \"Blocked\".",
    ],
    expected="You can switch into the Educator workspace and open every page in it.",
))

T.append(task(
    "Educator pages on a computer and a phone", E, "/educator", "normal", WHO_EDU,
    TO_EDU,
    [
        "On a computer, open Overview, Learners, Sales, Payouts and Educator profile.",
        "Open one of your TEST courses and click through its tabs: Overview, Curriculum, Details, Price and access, and Learners.",
        "Do the same on a phone.",
    ],
    VISUAL_LOOK,
    expected="Every Educator page and every course tab looks tidy on a computer and on a phone.",
))

T.append(task(
    "Build a recorded course: modules, lessons and a quiz", EF, "/educator/new", "high", WHO_EDU, TO_EDU,
    [
        "Press \"New course\". Choose \"Recorded\", fill in \"Title\" (start with TEST) and \"One line about it\", and press \"Start building\".",
        "On \"Curriculum\", name your first module and press \"Add module\". Add a second one.",
        "Under the first module, press \"Lesson\". Click the new lesson to open it.",
        "Fill in \"Lesson title\", paste a YouTube or Vimeo link under \"Video\", write a few lines under \"Write the lesson\", and set \"Minutes\". Tick \"Free preview\" and \"Live for learners\". Add a small file under \"Files to download\". Press \"Save lesson\".",
        "Back on Curriculum, move the lesson down and up with the arrows.",
        "Under the second module, press \"Quiz\". Open it, set \"Pass mark, percent\", write two questions with their answers, and press \"Save questions\".",
        "Press \"Preview\" at the top to see the course as a learner would.",
    ],
    [
        "Whether the video shows inside the lesson.",
        "Whether the length on Overview adds up from the lessons' minutes.",
        "Whether the file can be downloaded in the preview.",
        "Whether the free preview lesson is marked as such.",
    ],
    expected="The course is started, both modules and the lesson and quiz save, moving lessons works, and the preview shows the video, the file and the quiz.",
))

T.append(task(
    "Price a course, publish it, and answer the Global team", EF, "/educator", "high",
    WHO_EDU + " Use the TEST course from \"Build a recorded course: modules, lessons and a quiz\". A Global Admin tester reads it (see \"Approve a course from an educator\"); agree a time with them.",
    TO_EDU + ["Open your TEST course."],
    [
        "On \"Details\", fill in what learners will get and who it is for, and press \"Save details\".",
        "On \"Price and access\", set \"Price for everybody\" and \"Price for members\" (members should pay less), and press \"Save price and access\".",
        "On \"Overview\", read the \"Ready to publish\" list. Use \"Add\" beside anything not ticked, until \"Publish\" can be pressed.",
        "Press \"Publish\". The course now says \"Waiting for the Global team\".",
        "When the Global team sends it back, read their note at the top of Overview, change the course, and press \"Publish\" again.",
        "Once it says \"Published\", find it under Learning as a member. Then press \"Unpublish\" and check it leaves Learning.",
    ],
    [
        "Whether \"Publish\" stays greyed out until the essentials are done.",
        "Whether the course stays out of Learning until the Global team approves it.",
        "Whether you are told when the Global team answers.",
        "Whether the member and non-member prices show correctly on the course page.",
    ],
    expected="Publishing needs the essentials, the course waits for the Global team, their note reaches you, it goes live only once approved, and unpublishing takes it out of Learning.",
))

# ------------------------------------------------------------------ Pods and Groups

T.append(task(
    "Start here: the Pods and Groups workspace", P, "/pods-and-groups", "high", WHO_PG,
    TO_PG,
    [
        "Read the sidebar. Under \"Pods and Groups\": Overview, Requests to join and Meetings.",
        "On \"What you lead\", find \"Waiting for you\" (requests to join what you lead) and a card for each Pod or Group you lead, with \"Manage\".",
        "Open \"Requests to join\" and \"Meetings\".",
        "To go back to the member side, use the same \"ExpatPreneurs\" box and choose \"Member space\".",
        "On a phone, the bottom bar shows \"Overview\", \"Requests\", \"Meetings\" and \"Member view\". Look at each page there too.",
    ],
    [
        "That every page opens and shows only what you lead.",
        "That switching between \"Pods and Groups\" and \"Member space\" works both ways.",
    ] + VISUAL_LOOK,
    expected="You can switch into the Pods and Groups workspace, open every page in it, and it shows only what you lead.",
))

T.append(task(
    "Lead a Pod: accept, decline and look after members", PF, "/pods-and-groups", "high",
    WHO_PG + " For this task it must be a Pod. A second tester asks to join it.",
    TO_PG,
    [
        "On \"What you lead\", find your TEST Pod and its request under \"Waiting for you\".",
        "Press \"Add a line\", write a short welcome, then press \"Accept\".",
        "Ask the second tester to withdraw and ask again, or ask a third to ask. This time press \"Decline\".",
        "Open your Pod with \"Manage\". Under \"In it\", press \"Remove\" next to one person, then \"Take out\".",
        "Under \"Settings\", change \"Places\", \"How often it meets\" and \"Ends on\", and press \"Save\".",
        "Press \"Schedule a meeting\" and schedule one for next week.",
    ],
    ["Whether people from other Villages show their Village beside their name.", "Whether accepting fills a place and declining tells the person, with your line.", "Whether a full Pod refuses another accept.", "Whether the meeting appears under \"Coming up\"."],
    expected="Requests arrive with the person's Village, accepting and declining work and each person is told, removing works, settings save, and the meeting is scheduled for the people in the Pod.",
))

T.append(task(
    "Lead an Industry Group: requests, members and settings", PF, "/pods-and-groups", "normal",
    WHO_PG + " For this task it must be an Industry Group. A second tester asks to join it (see \"Ask to join an Industry Group, then leave it\").",
    TO_PG,
    [
        "Open \"Requests to join\". Find the request under \"Waiting for you\" and press \"Accept\".",
        "Open your Group with \"Manage\" on \"What you lead\". Check the person is now under \"In it\".",
        "Under \"Settings\", change \"What it is about\", paste a link under \"WhatsApp group link\", and set \"Status\" to \"Paused, no new requests\". Press \"Save\".",
        "Ask the second tester to open the Group page: they should see the WhatsApp link, and a person not in it should not be able to ask to join while it is paused.",
        "Set \"Status\" back to \"Open, taking requests\" and save.",
        "If you are not in the Group yourself, press \"Add myself\".",
    ],
    [
        "Whether the answered request moves under \"Answered\".",
        "Whether the WhatsApp link shows only to people in the Group.",
        "Whether \"Paused\" stops new requests.",
    ],
    expected="Accepting puts the person in the Group, settings save, the WhatsApp link shows only to people in it, and pausing stops new requests.",
))

T.append(task(
    "Schedule and run a meeting for your Pod or Group", PF, "/pods-and-groups/rooms", "normal",
    WHO_PG + " Agree a time with a second tester who is in your Pod or Group, and a third who is not in it.",
    TO_PG + ["In the sidebar, click \"Meetings\"."],
    [
        TEST_NAMES,
        "Under \"For\", choose your TEST Pod or Group. Fill in \"Title\", \"What it is for\", \"Date\", \"Time\" and \"Time zone\". Keep \"Use a lobby\" ticked and choose \"Do not record\". Press \"Open a room\".",
        "Check the meeting shows under \"Coming up\".",
        "Ask the tester who is in it to open their Live page and find the meeting. Ask the tester who is not in it to look too: they should not see it.",
        "At the agreed time, open the meeting from \"Coming up\" and go in. Let the second tester in when they knock.",
        "Leave the room when you are done.",
    ],
    [
        "Whether the meeting reaches only the people in your Pod or Group.",
        "Whether they get a reminder before it starts.",
        "Whether \"Live now\" shows on Meetings while it is running.",
    ],
    expected="The meeting is scheduled, only the people in the Pod or Group see it and are reminded, and you can run it and let them in.",
))

T.append(task(
    "A full Pod, a paused Pod and a closed Pod", PF, "/pods-and-groups", "normal",
    WHO_PG + " For this task it must be a Pod with at least three people in it. A second tester, not in the Pod, helps.",
    TO_PG + ["On \"What you lead\", open your TEST Pod with \"Manage\"."],
    [
        "Under \"Settings\", set \"Places\" to the number of people already in it, and press \"Save\".",
        "Ask the second tester to open the Pod's page. It should say \"This Pod is full\", with no way to ask.",
        "If somebody asked before it filled up, try to \"Accept\" them. It should be refused and say the Pod is full.",
        "Give it one more place and save. Set \"Status\" to \"Paused, no new requests\" and save. Ask the second tester to look again.",
        "Set \"Status\" to \"Closed\" and save. Check how the Pod now shows on the member Pods page.",
        "Put \"Status\" back to \"Open, taking requests\" and save.",
    ],
    [
        "Whether a full Pod refuses another accept and says why.",
        "Whether a paused or closed Pod stops new requests.",
        "Whether the wording on the member side matches what you set.",
    ],
    expected="A full Pod takes nobody else and says so, a paused or closed Pod stops new requests, and opening it again lets people ask.",
))

T.append(task(
    "You only see and change what you lead", PF, "/pods-and-groups", "normal",
    WHO_PG + " You need a Global Admin tester for the last steps, and it helps if another tester leads a different TEST Pod or Group.",
    TO_PG,
    [
        "On \"What you lead\" and \"Requests to join\", check that only your own Pods and Groups, and their requests, are listed.",
        "Open your Pod or Group with \"Manage\". Check there is no way to change who leads it: only the Global team names a lead.",
        "Ask the other lead for the address of their \"Manage\" page and open it yourself. You should not be able to see or change anything there.",
        "Ask the Global Admin tester to end your lead role under Members and roles.",
        "Reload the page. The \"Pods and Groups\" workspace should be gone from the \"ExpatPreneurs\" box, and the address should no longer show what you led.",
        "Ask the Global Admin tester to name you as lead again.",
    ],
    [
        "Whether anything that is not yours can be seen or changed.",
        "Whether losing the role takes the workspace away straight after a reload.",
    ],
    expected="You see and change only what you lead, you cannot change who leads, and the workspace goes when the Global team ends the role.",
))

# ------------------------------------------------------------------ SQL

# Titles changed from the first version, old title first.
RENAMED = {
    "Ask to join an Industry Group, then leave it": "Join and leave an Industry Group",
    "Propose a Pod, then ask to join one": "Propose a Pod, then join one",
    "Create an event through every step": "Create an event through all six steps",
    "Footer, legal pages and the smaller pages": "Footer, legal pages and the look of small pages",
    "Admin overview on a computer and a phone": "Admin overview and sidebar",
    "Global overview on a computer and a phone": "Global overview and sidebar",
    "Content tools: Pages, Wording and Menus": "Content pages: page builder, wording and menus",
    "Open and edit a Circle": "Create and edit a Circle",
    "Add people already in the community": "Add someone with a personal link",
    "Open a Village and change its status": "Create a Village and change its status",
    "Edit an email and send yourself a test": "Edit an email template",
    "Take a course to the end": "Take a free course to the end",
    "Member pages send a visitor to log in": "Members-only pages send a visitor to log in",
}


def q(s):
    assert "$t$" not in s
    return f"$t${s}$t$"


# python3 tasks_round_1.py --pods prints only the tasks changed for the
# Pods and Groups workspace, so nothing else the team edited is touched.
import sys
PODS_ROUND = {"Ask to join an Industry Group, then leave it", "Propose a Pod, then ask to join one", "Lead a Pod: accept, decline and look after members"}
if "--pods" in sys.argv:
    T = [t for t in T if t["title"] in PODS_ROUND]

# python3 tasks_round_1.py --levels prints only the Educator and Pods and
# Groups tasks, for the change that shows testers only their own levels.
if "--levels" in sys.argv:
    T = [t for t in T if t["area"].split(" · ")[0] in ("Educator", "Pods and Groups")]

rows = []
for t in T:
    for ch in "–—":
        assert ch not in t["instructions"] + t["expected"] + t["title"], t["title"]
    old = RENAMED.get(t["title"], t["title"])
    rows.append(
        f"({q(old)}, {q(t['title'])}, {q(t['area'])}, {q(t['instructions'])}, {q(t['expected'])}, '{t['start']}', '{t['priority']}')"
    )

joined = ",\n".join(rows)
HEAD = """-- Tester program, round 1, third version: the top of each task names only
-- the role (Visitor, Member, Local Admin, Global Admin); anything else to
-- arrange first, such as the private window, is under Before you start. The
-- way in is two short steps, and the reporting line is one sentence.
--
-- Existing tasks are updated in place (their reports are kept); tasks that
-- are not there yet are added. Safe to run more than once.
"""
if "--levels" in sys.argv:
    HEAD = """-- Tester program: tasks for the Educator and Pods and Groups levels.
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
"""

print(HEAD + f"""
with v(old_title, title, area, instructions, expected, start_path, priority) as (values
{joined}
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
   and v.title not in (select title from changed);""")
