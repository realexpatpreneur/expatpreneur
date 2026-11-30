// The words of the privacy, terms and cookie pages, taken from the coded
// pages so the builder versions say exactly the same.

type Legal = { h1: string; lead: string; note: string; sections: [string, string][] };

export const LEGAL: Record<"privacy" | "terms" | "cookies", Legal> = {
  "privacy": {
    "h1": "Privacy policy",
    "lead": "What we hold, why we hold it, and who can see it.",
    "note": "Draft. It matches what the platform does today. The entity, the contact address and the retention periods are still to be confirmed.",
    "sections": [
      [
        "What we collect",
        "What you give us when you request an invitation: your name, email, phone, city, business, industry, nationalities, languages and your answers. Later, what you choose to put on your profile, what you post, who you message, and which events you register for."
      ],
      [
        "Why",
        "To decide on your request, to place you in a Village and a Circle, to run the community, and to keep the balance of each Village. We do not sell anything to anyone, and we do not advertise to you."
      ],
      [
        "Who sees what",
        "Members see your profile as you chose to show it. The public sees only what you marked as public, and never your email, your phone or what you wrote for us. Your Local Admin sees your member record. The Global team sees all Villages."
      ],
      [
        "Nationalities",
        "We ask because a Village works better when it is mixed. It is used inside the admin workspaces only, never shown to members, and never a reason we give to anyone."
      ],
      [
        "Anonymous suggestions",
        "When you send a suggestion anonymously, no identifier is stored with it. Nobody, including us, can trace it back to you."
      ],
      [
        "Where it lives",
        "On Supabase and Vercel. Payments are handled by Stripe, who hold the card details; we never see them."
      ],
      [
        "Your rights",
        "You can ask for a copy of what we hold, correct it, or ask us to delete it. Write to [contact address]. If you are in the European Union you can also complain to your data protection authority."
      ],
      [
        "How long",
        "While you are a member, and for [period] afterwards. Declined requests are kept for [period] so we can recognise a repeat application."
      ]
    ]
  },
  "terms": {
    "h1": "Terms of service",
    "lead": "The agreement between ExpatPreneurs Global and its members.",
    "note": "Draft. Company details, governing law and fees are still to be confirmed, and this is reviewed before launch.",
    "sections": [
      [
        "Who we are",
        "ExpatPreneurs Global, [registered entity, registration number, registered address]."
      ],
      [
        "Membership",
        "Membership is by invitation and is personal to you. It cannot be transferred, shared or sold. We may decline a request without giving a reason, and we may end a membership where these terms or the community rules are broken."
      ],
      [
        "The community rules",
        "Members help before they sell. Members do not pitch in the groups or in messages that were not invited. What is shared inside a Circle stays inside it. Breaking these is the usual reason a membership ends."
      ],
      [
        "What you put here",
        "You keep what you write. You give us permission to show it to the members it was meant for, and to keep it while your membership lasts. You are responsible for what you post, and for having the right to post it."
      ],
      [
        "Fees",
        "Village Membership is priced in the currency of your own Village and is shown on the membership page before you pay. It renews automatically, and can be cancelled at any time, running until the end of the period already paid for. Event tickets are refundable as stated on the event."
      ],
      [
        "What we do not promise",
        "We introduce people. We do not guarantee business, referrals, revenue, or the conduct of any member. Advice from a member is theirs, not ours, and does not replace professional advice."
      ],
      [
        "Ending it",
        "You can leave at any time. We may suspend or end a membership for conduct that harms other members, and we will say why unless saying so would put someone at risk."
      ],
      [
        "Law",
        "These terms are governed by the law of [jurisdiction], and the courts of [jurisdiction] have exclusive jurisdiction."
      ]
    ]
  },
  "cookies": {
    "h1": "Cookie policy",
    "lead": "What we keep on your device, and why.",
    "note": "Draft. It matches what the platform sets today. It is reviewed before launch.",
    "sections": [
      [
        "Essential cookies",
        "One set by Supabase, which keeps you signed in and keeps the session secure. Without it you would have to sign in on every page. It cannot be switched off while you are using an account."
      ],
      [
        "Analytics",
        "Vercel counts page views to tell us which pages are used and how quickly they load. It does not follow you to other sites and it does not build a profile of you."
      ],
      [
        "Advertising",
        "None. We do not advertise to you and we do not let anyone else advertise to you here."
      ],
      [
        "Your choice",
        "You can clear or block cookies in your browser. Blocking the essential one will sign you out and keep you out."
      ]
    ]
  }
};
