import type { PbDoc } from "./types";
import {
  w, box, row, cols, sec, dark, washed, page, eyebrow, display, h1, h2, lead, body, button, buttons, image, narrow,
} from "./build";

// The starter library: ready sections and whole pages, built from the same
// widgets as everything else, so every part of them can be changed.

export type Starter = {
  key: string;
  name: string;
  group: string;
  kind: "section" | "page" | "header" | "footer";
  make: () => PbDoc;
};

const one = (n: ReturnType<typeof sec>) => page([n]);

export const SECTIONS: Starter[] = [
  {
    key: "hero-split",
    name: "Opening, words and a photograph",
    group: "Openings",
    kind: "section",
    make: () =>
      one(
        sec(
          [
            cols(
              [
                [
                  55,
                  [
                    eyebrow("ExpatPreneurs Global"),
                    display("Your business needs a village too.", narrow(620)),
                    lead("A curated network of expat entrepreneurs. Belong to a small, trusted community in your city, and reach people you can trust in other markets.", narrow(560)),
                    buttons(button("Request your invitation", "/apply"), button("See how it works", "/how-it-works", "line", false)),
                    w("faces", {}, { d: { mar: "12px 0px 0px 0px" } }),
                  ],
                  { d: { justify: "center", gap: "20px" } },
                ],
                [45, [image("/brand/members.jpg", "Members talking at a gathering", { d: { radius: "24px", imgh: "520px" }, m: { imgh: "320px" } })]],
              ],
              { d: { items: "center" } }
            ),
          ],
          { d: { pad: "72px 0px 96px 0px" } }
        )
      ),
  },
  {
    key: "hero-centre",
    name: "Opening, centred",
    group: "Openings",
    kind: "section",
    make: () =>
      one(
        sec(
          [
            eyebrow("How it works", { d: { items: "center" } }),
            h1("Local enough to belong. Global enough to grow.", { d: { align: "center", maxw: "760px", self: "center" } }),
            lead("Invitation, a Circle of fifty, and a Village in your city.", { d: { align: "center", maxw: "560px", self: "center" } }),
            row([button("Request your invitation", "/apply"), button("Find your Village", "/villages", "line", false)], { d: { justify: "center", gap: "12px", mar: "12px 0px 0px 0px" } }),
          ],
          { d: { pad: "112px 0px 112px 0px", items: "stretch" } }
        )
      ),
  },
  {
    key: "hero-photo",
    name: "Opening over a photograph",
    group: "Openings",
    kind: "section",
    make: () =>
      one(
        sec(
          [
            eyebrow("Dubai Village"),
            display("Arrive as an expat. Build like a local.", narrow(760)),
            lead("Meet the people building around you, once a month, in person.", narrow(500)),
            buttons(button("Find your Village", "/villages", "mint"), button("See the events", "/events", "light", false)),
          ],
          {
            d: { pad: "160px 0px 120px 0px", minh: "620px", justify: "end", bgImg: "/brand/table.jpg", overlay: "#0F1419", overlayOp: "62" },
            m: { pad: "120px 0px 64px 0px", minh: "520px" },
          },
          { width: "full", tone: "dark" }
        )
      ),
  },
  {
    key: "features-3",
    name: "Three things, with icons",
    group: "Content",
    kind: "section",
    make: () =>
      one(
        sec([
          eyebrow("Why it works"),
          h2("Big enough to open doors. Small enough to know each other.", narrow(640)),
          cols(
            [
              [33.33, [w("iconbox", { icon: "users", title: "A Circle of fifty", text: "Your home base, small enough that people know your name." })]],
              [33.33, [w("iconbox", { icon: "pin", title: "A Village in your city", text: "Local gatherings, local knowledge and the people building around you." })]],
              [33.33, [w("iconbox", { icon: "globe", title: "The whole network", text: "Reach members, events and markets wherever there is a Village." })]],
            ],
            { d: { gap: "40px", mar: "24px 0px 0px 0px" } }
          ),
        ])
      ),
  },
  {
    key: "cards-3",
    name: "Three cards",
    group: "Content",
    kind: "section",
    make: () => {
      const card = (icon: string, title: string, text: string) =>
        box([w("iconbox", { icon, title, text })], { d: { pad: "28px 28px 28px 28px", bw: "1px", bc: "#E3E6EA", radius: "18px", bg: "#FFFFFF", hbc: "#0F1419" } });
      return one(
        washed([
          h2("Where things happen"),
          cols(
            [
              [33.33, [card("chat", "Daily conversation on WhatsApp", "Each Circle, Industry Group and Pod has its own private WhatsApp group.")]],
              [33.33, [card("grid", "Everything else on the platform", "Your profile, the Directory, Ask & Offer, events, businesses and learning.")]],
              [33.33, [card("cal", "In person every month", "Each Village holds at least one meaningful gathering a month.")]],
            ],
            { d: { gap: "24px", mar: "16px 0px 0px 0px", items: "stretch" } }
          ),
        ])
      );
    },
  },
  {
    key: "split-image",
    name: "Photograph beside words",
    group: "Content",
    kind: "section",
    make: () =>
      one(
        sec([
          cols(
            [
              [50, [image("/brand/table.jpg", "A table of members at dinner", { d: { radius: "24px", imgh: "460px" }, m: { imgh: "280px" } })]],
              [
                50,
                [
                  eyebrow("Why this exists"),
                  h2("It takes a village."),
                  body("It takes a village to raise a child. We believe the same is true of the businesses we build far from home."),
                  w("list", {}),
                  buttons(button("Read the founder's story", "/media", "line")),
                ],
                { d: { justify: "center", gap: "18px" } },
              ],
            ],
            { d: { items: "center" } }
          ),
        ])
      ),
  },
  {
    key: "steps",
    name: "Steps",
    group: "Content",
    kind: "section",
    make: () =>
      one(
        sec([
          eyebrow("The path"),
          h2("From invitation to your Circle"),
          w("steps", {
            items: [
              { title: "Request an invitation", text: "Tell us about you, your business and your expat journey." },
              { title: "Review", text: "Every request is read personally." },
              { title: "Welcome", text: "Once accepted, complete your profile and choose what the public can see." },
              { title: "Join your Circle", text: "You are placed in a Circle and added to its WhatsApp group." },
            ],
          }, { d: { mar: "24px 0px 0px 0px" } }),
        ])
      ),
  },
  {
    key: "numbers",
    name: "Numbers",
    group: "Content",
    kind: "section",
    make: () =>
      one(
        sec([
          cols([
            [25, [w("counter", { number: "50", label: "members at most in a Circle" })], { m: { width: "46%" } }],
            [25, [w("counter", { number: "6", label: "people in a Pod" })], { m: { width: "46%" } }],
            [25, [w("counter", { number: "1", label: "gathering a month, at least" })], { m: { width: "46%" } }],
            [25, [w("counter", { number: "30", suffix: "%", label: "at most of one nationality" })], { m: { width: "46%" } }],
          ], { d: { gap: "32px" }, m: { dir: "row", wrap: "wrap" } }),
        ], { d: { pad: "64px 0px 64px 0px" } })
      ),
  },
  {
    key: "quote",
    name: "A member's words",
    group: "Content",
    kind: "section",
    make: () => one(washed([w("quote", {}, { d: { maxw: "760px", self: "center" } })])),
  },
  {
    key: "faq",
    name: "Questions",
    group: "Content",
    kind: "section",
    make: () =>
      one(
        sec([
          cols([
            [35, [eyebrow("Questions"), h2("What people ask first")]],
            [
              65,
              [
                w("accordion", {
                  items: [
                    { title: "Who can join?", body: "Anyone building a business in a country that is not their country of origin, at any stage: an idea, a growing business or an expansion." },
                    { title: "How much does it cost?", body: "Membership is by invitation and costs nothing. One paid plan opens the rest of the network." },
                    { title: "What if I move city?", body: "Your profile and history come with you to the next Village." },
                  ],
                }),
              ],
            ],
          ]),
        ])
      ),
  },
  {
    key: "cta-dark",
    name: "Call to action, dark",
    group: "Calls to action",
    kind: "section",
    make: () =>
      one(
        dark([
          cols(
            [
              [55, [h2("Ready to find your Village?"), lead("Membership is by invitation. Every request is read personally.")]],
              [45, [row([button("Request your invitation", "/apply", "mint"), button("See membership", "/membership", "light", false)], { d: { justify: "end", gap: "12px" }, m: { justify: "start" } })]],
            ],
            { d: { items: "center" } }
          ),
        ], { d: { pad: "80px 0px 80px 0px" } })
      ),
  },
  {
    key: "cta-box",
    name: "Call to action in a box",
    group: "Calls to action",
    kind: "section",
    make: () =>
      one(
        sec([
          box(
            [
              h2("Hear about the open gatherings.", { d: { items: "center" } }),
              body("Some gatherings are open to anybody. We will write when one is near you, and not otherwise.", { d: { align: "center", maxw: "520px", self: "center" } }),
              w("newsletter", { source: "page" }, { d: { maxw: "460px", self: "center", width: "100%" } }),
            ],
            { d: { pad: "56px 40px 56px 40px", radius: "24px", bg: "#F4F6F8", bw: "1px", bc: "#E3E6EA", gap: "16px" }, m: { pad: "36px 20px 36px 20px" } }
          ),
        ])
      ),
  },
  {
    key: "events",
    name: "Coming events",
    group: "From the platform",
    kind: "section",
    make: () =>
      one(
        sec([
          row([box([eyebrow("Events"), h2("Coming up")], { d: { gap: "12px" } }), button("All events", "/events", "line", true, "sm")], { d: { justify: "between", items: "end" } }),
          w("events", { count: "3" }),
        ])
      ),
  },
  {
    key: "villages",
    name: "The Villages",
    group: "From the platform",
    kind: "section",
    make: () => one(washed([eyebrow("Villages"), h2("Find your Village"), w("villages", { count: "8" })])),
  },
  {
    key: "stories",
    name: "Latest stories",
    group: "From the platform",
    kind: "section",
    make: () =>
      one(
        sec([
          row([box([eyebrow("Media"), h2("Stories from the network")], { d: { gap: "12px" } }), button("All stories", "/media", "line", true, "sm")], { d: { justify: "between", items: "end" } }),
          w("articles", { count: "3" }),
        ])
      ),
  },
  {
    key: "plans",
    name: "Plans and prices",
    group: "From the platform",
    kind: "section",
    make: () => one(sec([eyebrow("Membership", { d: { items: "center" } }), h2("Two ways to belong", { d: { items: "center" } }), w("plans", {}, { d: { mar: "16px 0px 0px 0px" } })])),
  },
  {
    key: "stats",
    name: "Network numbers, live",
    group: "From the platform",
    kind: "section",
    make: () => one(dark([w("stats", {})], { d: { pad: "64px 0px 64px 0px" } })),
  },
  {
    key: "contact",
    name: "Contact form",
    group: "From the platform",
    kind: "section",
    make: () =>
      one(
        sec([
          cols([
            [55, [h1("Write to us."), lead("A real person reads every message, usually within two working days.", narrow(500)), w("contact", {})]],
            [45, [w("note", { tone: "mint", title: "Joining?", text: "Request your invitation instead. It reaches the right Village directly." }), w("list", { icon: "mail", items: [{ text: "Partnerships", href: "/contact?kind=partnership" }, { text: "Press", href: "/contact?kind=press" }] })]],
          ]),
        ])
      ),
  },
  {
    key: "gallery",
    name: "Photographs",
    group: "Content",
    kind: "section",
    make: () => one(sec([h2("From the gatherings"), w("gallery", {})])),
  },
];

export const PAGES: Starter[] = [
  {
    key: "landing",
    name: "Landing page",
    group: "Pages",
    kind: "page",
    make: () =>
      page([
        ...SECTIONS.find((s) => s.key === "hero-split")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "features-3")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "split-image")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "steps")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "quote")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "faq")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "cta-dark")!.make().nodes,
      ]),
  },
  {
    key: "about",
    name: "About page",
    group: "Pages",
    kind: "page",
    make: () =>
      page([
        ...SECTIONS.find((s) => s.key === "hero-centre")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "split-image")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "numbers")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "quote")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "cta-dark")!.make().nodes,
      ]),
  },
  {
    key: "event",
    name: "Event or campaign page",
    group: "Pages",
    kind: "page",
    make: () =>
      page([
        ...SECTIONS.find((s) => s.key === "hero-photo")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "cards-3")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "events")!.make().nodes,
        ...SECTIONS.find((s) => s.key === "cta-box")!.make().nodes,
      ]),
  },
  {
    key: "text",
    name: "Plain text page",
    group: "Pages",
    kind: "page",
    make: () =>
      page([
        sec(
          [
            h1("Page title"),
            lead("One line on what this page is about.", narrow(620)),
            body("## A heading\nWrite the page here. Bold, italics, links and bullet lists all work.\n- A point\n- Another point", { d: { maxw: "720px", mar: "16px 0px 0px 0px" } }),
          ],
          { d: { pad: "72px 0px 104px 0px", gap: "16px" } }
        ),
      ]),
  },
];

export const STARTERS: Starter[] = [...SECTIONS, ...PAGES];
