import type { PbDoc, PbNode } from "./types";
import { LEGAL } from "./legal-text";
import {
  w, box, row, cols, sec, dark, washed, page, eyebrow, h1, h2, h3, lead, body, small, button, buttons, image, narrow,
} from "./build";

// The site's own pages, rebuilt from widgets with the words and pictures
// they have in the code, so each one opens in the builder looking as it
// does on the site. The coded version keeps showing until a page is
// published from the builder.

const P = {
  tomas: "/brand/face-c.jpg",
  ines: "/brand/face-b.jpg",
  julien: "/brand/face-a.jpg",
  nadia: "/brand/cafe.jpg",
  kristiane: "/brand/founder.jpg",
  reader: "/brand/invite.jpg",
  members: "/brand/members.jpg",
  table: "/brand/table.jpg",
  globe: "/brand/globe.png",
  village: "/brand/village.png",
  circle: "/brand/circle.png",
};

const faces = (srcs: string[], text = "", size = 42) => w("faces", { items: srcs.map((src) => ({ src })), text, size: String(size) });
const label = (text: string, looks?: Parameters<typeof w>[2]) => w("badge", { text, dot: false }, looks);
const ink = { d: { color: "#0F1419" } };
const paperCard = (kids: PbNode[], extra: Record<string, string> = {}) =>
  box(kids, { d: { bg: "#FFFFFF", bw: "1px", bc: "#E3E6EA", radius: "8px", pad: "16px 18px 16px 18px", shadow: "soft", gap: "10px", ...extra } });
const darkCard = (kids: PbNode[], extra: Record<string, string> = {}) =>
  box(kids, { d: { bg: "#0F1419", radius: "8px", pad: "14px 16px 14px 16px", gap: "4px", ...extra } }, { tone: "dark" });

// A heading on the left and a link or a line on the right, as the coded
// pages set their section heads.
const head = (left: PbNode[], right: PbNode) =>
  row([box(left, { d: { gap: "14px" } }), right], { d: { justify: "between", items: "end", gap: "20px", mar: "0px 0px 12px 0px" }, m: { dir: "column", items: "start" } });
const ulink = (label: string, href: string) => button(label, href, "link", false);

// The closing panel most pages end with.
function closer(title: string, text: string, primary: [string, string], second: [string, string], photo = P.members): PbNode {
  return sec(
    [
      cols(
        [
          [
            55,
            [h2(title), body(text, { d: { size: "16px", maxw: "460px" } }), buttons(button(primary[0], primary[1]), button(second[0], second[1], "line", false))],
            { d: { pad: "56px 52px 56px 52px", justify: "center" }, m: { pad: "32px 24px 32px 24px" } },
          ],
          [45, [image(photo, "Members working together", { d: { imgh: "100%", minh: "320px" } })], { d: { minh: "320px" } }],
        ],
        { d: { gap: "0px", bg: "#F4F6F8", radius: "8px", items: "stretch" } }
      ),
    ],
    { d: { pad: "0px 0px 104px 0px" } }
  );
}

// ------------------------------------------------------------------ home

function home(): PbDoc {
  const hero = sec(
    [
      cols(
        [
          [
            52,
            [
              label("Dubai is open. Lisbon is next."),
              h1("Arrive as an Expat.\nBuild like a local.", { d: { maxw: "560px", mar: "8px 0px 0px 0px" } }),
              lead("A curated network for founders building in a country that is not their own. A Circle in your city who know your name, and people you can trust in every other Village.", narrow(560)),
              buttons(button("Request your invitation", "/apply"), button("Find your Village", "/villages", "line", false)),
              box(
                [faces([P.tomas, P.ines, P.julien, P.nadia], "Founders from more than 25 countries, meeting every month in their own city.")],
                { d: { mar: "20px 0px 0px 0px", pad: "28px 0px 0px 0px", bw: "1px 0px 0px 0px", bc: "#E3E6EA" } }
              ),
            ],
            { d: { gap: "18px", justify: "center" } },
          ],
          [
            48,
            [
              box(
                [
                  image(P.tomas, "", { d: { pos: "absolute", top: "0px", right: "0px", w: "70%", imgh: "430px", radius: "8px" }, m: { imgh: "300px" } }),
                  image(P.ines, "", { d: { pos: "absolute", left: "0px", top: "210px", w: "40%", imgh: "250px", radius: "8px", bw: "6px", bc: "#FFFFFF" }, m: { top: "150px", imgh: "170px" } }),
                  paperCard(
                    [
                      faces([P.ines], "Inês, Lisbon Village, replied to your Ask", 32),
                      small("“I worked with a great Portuguese copywriter. I can introduce you.”", { d: { color: "#0F1419", size: "14px" } }),
                    ],
                    { pos: "absolute", left: "8%", top: "40px", w: "60%", z: "3" }
                  ),
                  darkCard(
                    [w("heading", { text: "Founders dinner", look: "h4", tag: "p" }, { d: { size: "14px" } }), small("Thursday, 7:30 PM. Dubai Marina, 24 going")],
                    { pos: "absolute", right: "6%", bottom: "20px", w: "52%", z: "3" }
                  ),
                  label("Tomás, São Paulo to Dubai", { d: { pos: "absolute", right: "16px", top: "16px", z: "3" } }),
                ],
                { d: { minh: "520px" }, m: { minh: "420px" } }
              ),
            ],
          ],
        ],
        { d: { items: "center" } }
      ),
    ],
    { d: { pad: "24px 0px 80px 0px" } }
  );

  const person = (src: string, name: string, role: string, route: string) =>
    w("imagebox", { src, alt: name, title: name, text: `${role}\n${route}` }, { d: { imgh: "300px" }, m: { imgh: "200px" } });
  const people = sec(
    [
      head([h2("Everyone here once landed somewhere new.", narrow(620))], ulink("Meet the members", "/members")),
      cols(
        [
          [25, [person(P.tomas, "Tomás Ribeiro", "Brand designer, Norte Studio", "São Paulo, Lisbon, now Dubai")], { m: { width: "46%" } }],
          [25, [person(P.ines, "Inês Carvalho", "Founder, Casa Tinta", "Rio, Spain, now Lisbon")], { m: { width: "46%" } }],
          [25, [person(P.julien, "Julien Moreau", "Cofounder, Stackleaf", "France, Canada, now Dubai")], { m: { width: "46%" } }],
          [25, [person(P.nadia, "Nadia Mbarga", "Founder, Mbarga Hospitality", "Cameroon, France, now Dubai")], { m: { width: "46%" } }],
        ],
        { d: { gap: "24px" }, m: { dir: "row", wrap: "wrap" } }
      ),
    ],
    { d: { pad: "0px 0px 104px 0px" } }
  );

  const jstep = (src: string, when: string, title: string, text: string) =>
    row(
      [
        image(src, "", { d: { w: "52px", imgh: "52px", radius: "50%", bw: "2px", bc: "rgba(255,255,255,.4)" } }),
        box([eyebrow(when), h3(title, { d: { size: "21px" } }), body(text)], { d: { gap: "6px" } }),
      ],
      { d: { items: "start", wrap: "nowrap", gap: "20px", pad: "0px 0px 28px 0px" } }
    );
  const journey = dark([
    cols([
      [
        45,
        [
          eyebrow("What changes when you join"),
          h2("Tomás moved to Dubai knowing nobody. Six months later, people come to him."),
          box(
            [
              image(P.tomas, "Tomás Ribeiro", { d: { imgh: "560px", radius: "6px" }, m: { imgh: "380px" } }),
              row([label("Dubai Village"), label("Circle 02"), label("Creative & Design")], { d: { pos: "absolute", left: "16px", bottom: "16px", gap: "8px" } }),
            ],
            { d: { mar: "20px 0px 0px 0px" } }
          ),
        ],
      ],
      [
        55,
        [
          jstep(P.globe, "Day one", "A new city, a new licence, no one to ask", "He brings Norte Studio from São Paulo by way of Lisbon. Every contact he had stays behind."),
          jstep(P.julien, "Week two", "Welcomed into a Circle of fifty", "Julien, his Circle Host, adds him to the group. Thirty three founders from a dozen countries say hello before lunch."),
          jstep(P.nadia, "Month one", "A seat at the founders dinner", "No pitches, one long table. He sits beside Nadia, who runs cafés across the city and needs a new identity for the next one."),
          jstep(P.ines, "Month three", "An answer from another Village", "A client wants to launch in Lisbon too. He posts an Ask, and Inês replies from Lisbon with the copywriter she trusts."),
          jstep(P.tomas, "Month six", "Now he is the one people ask", "When Priya needs a product photographer, Tomás sends two names within the hour. He is not new here any more."),
          buttons(button("See how it works", "/how-it-works", "mint")),
        ],
        { d: { justify: "center", gap: "0px" } },
      ],
    ]),
  ]);

  const words = sec([
    cols(
      [
        [42, [image(P.ines, "Inês Carvalho", { d: { imgh: "540px", radius: "6px", maxw: "440px" }, m: { imgh: "380px" } })]],
        [
          58,
          [
            w("quote", {
              text: "I moved to Lisbon knowing two people. Four months later I had a supplier, an accountant and somebody to have dinner with on a Tuesday.",
              name: "Inês Carvalho",
              role: "Founder of Casa Tinta, Lisbon Village",
              photo: "",
            }, { d: { size: "26px" } }),
          ],
          { d: { justify: "center" } },
        ],
      ],
      { d: { items: "center" } }
    ),
  ]);

  const layer = (src: string, title: string, text: string) =>
    row([image(src, "", { d: { w: "64px", imgh: "64px" } }, { fit: "contain" }), box([h3(title, { d: { size: "18px" } }), body(text)], { d: { gap: "6px" } })], {
      d: { items: "start", wrap: "nowrap", gap: "16px", pad: "28px 28px 28px 28px" },
    });
  const built = sec(
    [
      head([eyebrow("How it is built"), h2("Big enough to open doors. Small enough to know each other.", narrow(620))], body("Every member belongs to three places at once. As the network grows, your home base stays human sized.", { d: { size: "16px", maxw: "380px" } })),
      image(P.members, "Members of one Village working through a problem together", { d: { imgh: "380px", radius: "6px 6px 0px 0px", mar: "16px 0px 0px 0px" }, m: { imgh: "240px" } }),
      cols(
        [
          [33.33, [layer(P.globe, "Global", "Reach members, events and markets wherever there is a Village.")]],
          [33.33, [layer(P.village, "Village", "Your city. Local gatherings, local knowledge and the people building around you.")]],
          [33.33, [layer(P.circle, "Circle", "Your home base of up to fifty members, where real relationships form.")]],
        ],
        { d: { gap: "0px", bw: "0px 1px 1px 1px", bc: "#E3E6EA", mar: "-24px 0px 0px 0px", radius: "0px 0px 6px 6px" } }
      ),
    ],
    { d: { pad: "0px 0px 104px 0px" } }
  );

  const act = (icon: string, title: string, text: string) => w("iconbox", { icon, title, text, place: "left" });
  const askCard = box(
    [
      row([w("heading", { text: "Ask", look: "eyebrow", tag: "p" }, ink), small("All Villages"), small("Suppliers"), label("Open", { d: { mar: "0px 0px 0px 0px" } })], {
        d: { gap: "12px", pad: "14px 22px 14px 22px", bw: "0px 0px 1px 0px", bc: "#E3E6EA" },
      }),
      box(
        [
          faces([P.tomas], "Tomás Ribeiro, Dubai Village. Yesterday", 44),
          h3("Looking for a copywriter who writes in Portuguese and Arabic", { d: { size: "22px" } }),
          body("For a hospitality client launching in Dubai and Lisbon. Around ten pages of website copy in October."),
        ],
        { d: { pad: "24px 22px 24px 22px", gap: "14px" } }
      ),
      box(
        [faces([P.ines], "Inês Carvalho, Lisbon Village", 44), body("I worked with a great Portuguese copywriter. Not sure about Arabic, but I can introduce you.")],
        { d: { pad: "20px 22px 20px 22px", bg: "#FAFBFC", bw: "1px 0px 0px 0px", bc: "#E3E6EA", gap: "8px" } }
      ),
      row([small("Dubai to Lisbon in one reply.", { d: { color: "#FFFFFF" } }), small("Members only", { d: { color: "#A8DCD1", weight: "600" } })], {
        d: { justify: "between", pad: "14px 22px 14px 22px", bg: "#0F1419" },
      }),
    ],
    { d: { bg: "#FFFFFF", bw: "1.5px", bc: "#0F1419", radius: "6px", shadow: "lift", gap: "0px" } }
  );
  const acts = washed([
    cols([
      [
        50,
        [
          eyebrow("What members do here"),
          h2("Ask, offer, and meet the person who has done it before."),
          box(
            [
              act("hand", "Ask and offer", "Post what you need or what you can give, and track it until it is resolved."),
              act("search", "Find the right people", "Search by skill, language and the markets people actually know."),
              act("cal", "Meet in person", "Monthly gatherings in your Village, and events in other cities."),
              act("globe", "Explore new markets", "Talk to members who already build where you want to go."),
            ],
            { d: { gap: "26px", mar: "20px 0px 0px 0px" } }
          ),
        ],
      ],
      [50, [askCard], { d: { justify: "center" } }],
    ]),
  ]);

  const path = sec([
    cols(
      [
        [55, [eyebrow("From invitation to your Circle"), h2("Seven steps from new in town to known in the room.", narrow(560))]],
        [
          45,
          [
            row([image(P.reader, "A member who reads invitation requests", { d: { w: "132px", imgh: "88px", radius: "6px" } }), body("Every request is read by a person in the Village you are asking to join.", { d: { maxw: "260px" } })], {
              d: { wrap: "nowrap", gap: "16px", justify: "end" },
              m: { justify: "start" },
            }),
          ],
          { d: { justify: "end" } },
        ],
      ],
      { d: { items: "end" } }
    ),
    w(
      "steps",
      {
        items: [
          { title: "Request an invitation", text: "Tell us about you, your business and your expat journey." },
          { title: "Review", text: "A person in your chosen Village reads it." },
          { title: "Welcome", text: "Complete your profile and choose what the public can see." },
          { title: "Village Membership", text: "Membership begins when it is paid for." },
          { title: "Join your Circle", text: "Once it begins you are placed in a Circle and added to its WhatsApp group." },
          { title: "Take part", text: "Ask, offer, meet and explore other Villages." },
          { title: "Move with you", text: "Change city and your profile and history come with you." },
        ],
      },
      { d: { mar: "40px 0px 0px 0px" } }
    ),
  ]);

  const founder = sec(
    [
      cols(
        [
          [45, [image(P.kristiane, "Kristiane Charrier, founder of ExpatPreneurs", { d: { imgh: "460px" }, m: { imgh: "320px" } })], { d: { gap: "0px" } }],
          [
            55,
            [
              eyebrow("From the founder"),
              h2("Six countries, one lesson: local belonging needs global continuity."),
              body("Kristiane Charrier rebuilt her network at every move. The first ExpatPreneurs community, in Luanda, showed her why a local group is not enough on its own.", { d: { size: "16px", maxw: "460px" } }),
              buttons(button("Read the story", "/media/six-countries-one-lesson-local-belonging-needs-global-continuity", "link", false)),
            ],
            { d: { pad: "56px 52px 56px 52px", justify: "center" }, m: { pad: "32px 24px 32px 24px" } },
          ],
        ],
        { d: { gap: "0px", bg: "#0F1419", radius: "6px", items: "stretch" } }
      ),
    ],
    { d: { pad: "0px 0px 104px 0px" } }
  );
  founder.kids![0].props = { ...founder.kids![0].props, tone: "dark" };

  const villages = sec(
    [head([eyebrow("The Villages"), h2("Find yours.")], ulink("Suggest a city", "/villages/suggest")), w("villages", { count: "8", layout: "list" })],
    { d: { pad: "0px 0px 104px 0px" } }
  );

  return page([
    hero,
    people,
    journey,
    words,
    built,
    acts,
    path,
    founder,
    villages,
    closer("Your Circle is waiting to meet you.", "ExpatPreneurs is by invitation. Tell us who you are, and a person in your Village will read it.", ["Request your invitation", "/apply"], ["Discover the community", "/discover"]),
  ]);
}

// ------------------------------------------------------------------ how it works

function how(): PbDoc {
  const scale = (tag: string, tagColour: string, title: string, text: string, extra: PbNode[], photo?: string, darkCard = false) =>
    box(
      [
        ...(photo ? [image(photo, "", { d: { imgh: "180px", radius: "0px" } })] : []),
        box(
          [
            w("heading", { text: tag, look: "eyebrow", tag: "p" }, { d: { color: tagColour } }),
            h3(title, { d: { size: "28px", weight: "800" } }),
            body(text),
            ...extra,
          ],
          { d: { pad: "24px 24px 24px 24px", gap: "10px" } }
        ),
      ],
      { d: { bg: darkCard ? "#0F1419" : "#FFFFFF", bw: "1.5px", bc: "#0F1419", radius: "6px", shadow: darkCard ? "mint" : "lift", gap: "0px", grow: "1" } },
      darkCard ? { tone: "dark" } : {}
    );

  return page([
    sec(
      [
        cols(
          [
            [
              52,
              [
                eyebrow("How it works"),
                h1("Belong in your city. Reach every other one.", narrow(600)),
                lead("Local community gives you belonging. The global network gives you continuity, reach and access. You get both.", narrow(560)),
                buttons(button("Request your invitation", "/apply"), button("See membership", "/membership", "line", false)),
              ],
              { d: { justify: "center", gap: "18px" } },
            ],
            [
              48,
              [
                box(
                  [
                    image(P.tomas, "", { d: { pos: "absolute", left: "0px", top: "48px", w: "46%", imgh: "280px", radius: "6px" }, m: { imgh: "200px" } }),
                    image(P.ines, "", { d: { pos: "absolute", right: "0px", top: "0px", w: "48%", imgh: "260px", radius: "6px" }, m: { imgh: "190px" } }),
                    image(P.nadia, "", { d: { pos: "absolute", left: "30%", bottom: "0px", w: "40%", imgh: "200px", radius: "6px", bw: "6px", bc: "#FFFFFF" }, m: { imgh: "150px" } }),
                    label("Dubai", { d: { pos: "absolute", left: "12px", top: "60px", z: "3" } }),
                    label("Lisbon", { d: { pos: "absolute", right: "12px", top: "12px", z: "3" } }),
                    paperCard([faces([P.julien, P.tomas], "Circle 02 coffee morning. Bring one thing you need help with", 34)], { pos: "absolute", right: "0px", bottom: "36px", w: "62%", z: "3" }),
                  ],
                  { d: { minh: "470px" }, m: { minh: "380px" } }
                ),
              ],
            ],
          ],
          { d: { items: "center" } }
        ),
      ],
      { d: { pad: "64px 0px 96px 0px" } }
    ),
    sec(
      [
        eyebrow("Three places at once"),
        head([h2("Big enough to open doors. Small enough to know each other.", narrow(560))], body("Every member belongs to all three at once. As the network grows, your home base stays human sized.", { d: { size: "16px", maxw: "380px" } })),
        cols(
          [
            [36, [scale("Reach", "#A8DCD1", "Global", "The whole network. Reach members, events and markets wherever there is a Village.", [w("villages", { count: "6", layout: "list" })], undefined, true)]],
            [32, [scale("Home", "#4074AE", "Village", "Your city. Local gatherings, local knowledge and the people building businesses around you.", [faces([P.tomas, P.julien, P.nadia], "", 34)], P.members)]],
            [32, [scale("Belonging", "#2F8F77", "Circle", "A home base of up to fifty members, where lasting relationships form.", [faces([P.ines, P.tomas], "Never more than 50", 34)], P.table)]],
          ],
          { d: { gap: "20px", items: "stretch", mar: "16px 0px 0px 0px" } }
        ),
      ],
      { d: { pad: "0px 0px 104px 0px" } }
    ),
    washed([
      eyebrow("Across all three"),
      h2("Your field and your goals get their own people too.", narrow(620)),
      cols(
        [
          [50, [box([row([h3("Industry Groups", { d: { size: "22px" } }), faces([P.tomas, P.ines, P.julien], "", 38)], { d: { justify: "between" } }), body("Stable groups by profession, such as Creative & Design or Hospitality. They connect you with people in your field across Circles and, over time, across Villages.", { d: { size: "16px" } })], { d: { bg: "#FFFFFF", bw: "1px", bc: "#E3E6EA", radius: "8px", pad: "32px 32px 32px 32px", gap: "14px", grow: "1" } })]],
          [50, [box([h3("Pods", { d: { size: "22px" } }), body("Small groups of about six members working toward a shared goal, such as accountability or entering a new market. Each Pod has a lead, a rhythm and an end date.", { d: { size: "16px" } }), faces([P.nadia, P.tomas, P.kristiane, P.julien, P.ines], "", 44)], { d: { bg: "#FFFFFF", bw: "1px", bc: "#E3E6EA", radius: "8px", pad: "32px 32px 32px 32px", gap: "14px", grow: "1" } })]],
        ],
        { d: { gap: "24px", items: "stretch", mar: "24px 0px 0px 0px" } }
      ),
    ]),
    sec([
      eyebrow("Where things happen"),
      h2("A chat for every day, a platform for everything else, a table every month.", narrow(620)),
      cols(
        [
          [33.33, [h3("Daily conversation on WhatsApp", { d: { size: "19px" } }), body("Each Circle, Industry Group and Pod has its own private WhatsApp group."), box([paperCard([faces([P.nadia], "Anyone know a good bilingual accountant?", 26)], { shadow: "" }), darkCard([small("Kenji at Numbers & Co. I will intro you.", { d: { color: "#FFFFFF" } })], { self: "end" }), paperCard([faces([P.ines], "Seconded. He did mine too.", 26)], { shadow: "" })], { d: { bg: "#F4F6F8", pad: "18px 18px 18px 18px", radius: "6px", gap: "10px", minh: "240px", justify: "center", mar: "10px 0px 0px 0px" } })]],
          [33.33, [h3("Everything else on the platform", { d: { size: "19px" } }), body("Your profile, the Directory, Ask & Offer, events, businesses and learning."), box([faces([P.tomas], "Tomás Ribeiro, Brand designer, Norte Studio", 52), small("São Paulo, Lisbon, now Dubai"), small("**Can help with:** brand identity, naming, pitch decks"), small("**Looking for:** hospitality clients in the Gulf")], { d: { bw: "1px", bc: "#0F1419", pad: "20px 20px 20px 20px", radius: "6px", gap: "10px", minh: "240px", mar: "10px 0px 0px 0px" } })]],
          [33.33, [h3("In person every month", { d: { size: "19px" } }), body("Each Village holds at least one meaningful gathering a month."), box([image(P.table, "The table at a founders dinner", { d: { imgh: "240px", radius: "6px" } }), label("Founders dinner, Dubai Marina", { d: { pos: "absolute", left: "14px", bottom: "14px" } })], { d: { mar: "10px 0px 0px 0px" } })]],
        ],
        { d: { gap: "28px", mar: "28px 0px 0px 0px" } }
      ),
    ]),
    sec(
      [
        cols([
          [
            40,
            [
              eyebrow("From invitation to your Circle"),
              h2("Seven steps from new in town to known in the room."),
              image(P.reader, "A member who reads invitation requests", { d: { imgh: "280px", radius: "6px", mar: "16px 0px 0px 0px" } }, { caption: "Every request is read personally, by people in the Village you are asking to join." }),
            ],
          ],
          [
            60,
            [
              w("steps", {
                layout: "column",
                items: [
                  { title: "Request an invitation", text: "Share your business and your expat journey." },
                  { title: "Review", text: "Every request is read personally." },
                  { title: "Welcome", text: "Once accepted, complete your profile and choose what the public can see." },
                  { title: "Village Membership", text: "Membership begins when it is paid for. That is what opens the member side." },
                  { title: "Join your Circle", text: "Once your membership begins you are placed in a Circle and added to its WhatsApp group." },
                  { title: "Take part", text: "Ask, offer, meet people and explore other Villages." },
                  { title: "Move with you", text: "If you change city, your profile and history come with you." },
                ],
              }),
            ],
          ],
        ]),
      ],
      { d: { pad: "0px 0px 104px 0px" } }
    ),
    sec(
      [
        box(
          [
            row([faces([P.tomas, P.ines, P.nadia], "", 52), h2("Your Circle is waiting to meet you.")], { d: { gap: "20px", wrap: "nowrap" }, m: { wrap: "wrap" } }),
            row([button("Request your invitation", "/apply", "mint"), button("See membership", "/membership", "light", false)], { d: { gap: "12px" } }),
          ],
          { d: { dir: "row", justify: "between", items: "center", wrap: "wrap", gap: "32px", bg: "#0F1419", radius: "6px", pad: "52px 52px 52px 52px" }, m: { pad: "32px 24px 32px 24px" } },
          { tone: "dark" }
        ),
      ],
      { d: { pad: "0px 0px 104px 0px" } }
    ),
  ]);
}

// ------------------------------------------------------------------ membership

function membership(): PbDoc {
  const month = (kids: PbNode[], title: string, text: string) => box([...kids, h3(title, { d: { size: "17px", mar: "8px 0px 0px 0px" } }), body(text)], { d: { gap: "6px" } });
  return page([
    sec(
      [
        cols(
          [
            [60, [eyebrow("Membership"), h1("Your people. Your opportunities. Your village.", narrow(640)), lead("ExpatPreneurs is for anyone building a business in a country that is not their country of origin, at any stage: an idea, a growing business or an expansion. Membership is by invitation, for people who want to contribute as well as receive.", narrow(640))]],
            [40, [faces([P.tomas, P.ines, P.julien, P.nadia, P.kristiane], "", 52), body("Every request is read personally, by people in the Village you are asking to join.", { d: { maxw: "340px" } })], { d: { justify: "end" } }],
          ],
          { d: { items: "end" } }
        ),
      ],
      { d: { pad: "64px 0px 48px 0px" } }
    ),
    sec(
      [w("plans", {}), small("Membership is by invitation, and it begins when it is paid for. Once your request is accepted you finish your profile and then Village Membership opens the rest.", { d: { mar: "10px 0px 0px 0px" } })],
      { d: { pad: "0px 0px 104px 0px" } }
    ),
    washed([
      head([h2("What a Village Member's month can look like.", narrow(560))], ulink("How it works", "/how-it-works")),
      cols(
        [
          [33.33, [month([image(P.table, "The table at a founders dinner", { d: { imgh: "220px", radius: "6px" } })], "A seat at the table", "The monthly gathering in your Village, and preferential pricing on paid events.")]],
          [
            33.33,
            [
              month(
                [
                  box(
                    [faces([P.tomas], "Tomás, Dubai, wants to connect", 36), small("“I design brands for hotels and I am exploring Lisbon. Open to a short call?”", { d: { color: "#0F1419", size: "14px" } }), row([button("Accept", "", "dark", false, "sm"), button("Later", "", "line", false, "sm")], { d: { gap: "8px" } })],
                    { d: { bg: "#FFFFFF", bw: "1px", bc: "#0F1419", radius: "6px", pad: "20px 20px 20px 20px", gap: "14px", minh: "220px" } }
                  ),
                ],
                "People in every Village",
                "The global directory and connection requests across the network."
              ),
            ],
          ],
          [33.33, [month([image(P.members, "Members working together", { d: { imgh: "220px", radius: "6px" } })], "Your Circle, Hub and Pod", "Member-only groups where referrals and collaborations start.")]],
        ],
        { d: { gap: "28px", mar: "16px 0px 0px 0px" } }
      ),
    ]),
    sec([
      cols([
        [
          60,
          [
            h2("Questions"),
            w("accordion", {
              first: true,
              items: [
                { title: "Why is membership by invitation?", body: "So every Village stays trusted and useful. Every request is read personally." },
                { title: "Does membership cost anything?", body: "Village Membership is priced in the currency of your own Village, at the founding rate while founding places last there." },
                { title: "I am already in the Dubai WhatsApp group. Do I pay?", body: "Yes. Re-enrolling keeps your place in the group, and Village Membership is what opens the platform itself. Re-enrol first and you keep the founding rate while founding places last." },
                { title: "Who can request an invitation?", body: "Anyone building a business in a country that is not their country of origin, from the idea stage to expansion." },
                { title: "Why do you ask about my nationalities and the countries I have lived in?", body: "They make up your expat journey on your profile, so members can find people who know a market or speak a language." },
                { title: "Is ExpatPreneurs a place to sell?", body: "Members share their work in the right places, but relationships come first. Mass pitching is not allowed." },
                { title: "What if I move to another city?", body: "Your profile and history stay with you. You can ask to transfer to the Village in your new city." },
                { title: "Is this a dating space?", body: "No. It is a professional community built on warm, respectful connection." },
                { title: "Can I change membership later?", body: "Yes. Both are on the Village Membership page, and cancelling runs to the end of the period you have paid for." },
              ],
            }, { d: { mar: "12px 0px 0px 0px" } }),
          ],
        ],
        [
          40,
          [
            box(
              [
                image(P.kristiane, "Kristiane Charrier, founder of ExpatPreneurs", { d: { imgh: "260px" } }),
                box(
                  [
                    h3("What we expect from members", { d: { size: "21px" } }),
                    w("list", {
                      icon: "check",
                      items: ["Human before transaction", "Collaboration over competition", "Contribute as well as receive", "Respect professional boundaries", "Help keep the Village international"].map((text) => ({ text, href: "" })),
                    }),
                    ulink("Read our terms", "/legal/terms"),
                  ],
                  { d: { pad: "32px 32px 32px 32px", gap: "18px" } }
                ),
              ],
              { d: { bg: "#0F1419", radius: "6px", gap: "0px" } },
              { tone: "dark" }
            ),
          ],
        ],
      ]),
    ]),
  ]);
}

// ------------------------------------------------------------------ the legal pages

function legal(slug: "privacy" | "terms" | "cookies"): PbDoc {
  const t = LEGAL[slug];
  return page([
    sec(
      [
        w("menu", { menu: "legal", dir: "row" }),
        h1(t.h1, { d: { mar: "28px 0px 0px 0px" } }),
        lead(t.lead, narrow(560)),
        ...(t.note ? [w("note", { tone: "sun", title: "", text: t.note }, { d: { maxw: "620px", mar: "12px 0px 0px 0px" } })] : []),
      ],
      { d: { pad: "40px 0px 48px 0px", gap: "14px" } }
    ),
    sec(
      t.sections.map(([title, text], i) =>
        row(
          [
            w("heading", { text: String(i + 1).padStart(2, "0"), look: "h4", tag: "p" }, { d: { color: "#6B7683", w: "48px" } }),
            box([h3(title, { d: { size: "19px" } }), body(text)], { d: { gap: "8px" } }),
          ],
          { d: { items: "start", wrap: "nowrap", gap: "20px", pad: "26px 0px 26px 0px", bw: "1px 0px 0px 0px", bc: "#E3E6EA", maxw: "840px" } }
        )
      ),
      { d: { pad: "0px 0px 104px 0px", gap: "0px" } }
    ),
  ]);
}

// ------------------------------------------------------------------ contact and the invitation request

function contact(): PbDoc {
  const other = (href: string, title: string, line: string) =>
    w("iconbox", { icon: "arrowr", title, text: line, link: href, place: "left" }, { d: { pad: "20px 0px 20px 0px", bw: "0px 0px 1px 0px", bc: "#E3E6EA" } });
  return page([
    sec(
      [
        h1("Contact us", narrow(620)),
        lead("Questions about membership or a Village? We usually reply within two working days.", narrow(560)),
        row([button("General", "/contact", "line", false, "sm"), button("Partnerships", "/contact?kind=partnership", "line", false, "sm"), button("Press", "/contact?kind=press", "line", false, "sm")], { d: { gap: "8px", mar: "16px 0px 0px 0px" } }),
      ],
      { d: { pad: "56px 0px 44px 0px" } }
    ),
    sec(
      [
        cols([
          [58, [box([w("contact", {})], { d: { bw: "1px", bc: "#E3E6EA", radius: "8px", pad: "28px 28px 28px 28px" } })]],
          [
            42,
            [
              other("/apply", "You want to join", "Requesting an invitation is the way in, and it is read by a person."),
              other("/villages/suggest", "Your city is not here", "Villages open where enough people ask."),
              other("/apply/status", "You already applied", "Your reference and email show you where it stands."),
            ],
            { d: { gap: "0px" } },
          ],
        ]),
      ],
      { d: { pad: "0px 0px 104px 0px" } }
    ),
  ]);
}

function apply(): PbDoc {
  return page([
    sec(
      [
        cols([
          [
            60,
            [
              h1("Request an invitation", { d: { size: "46px" }, m: { size: "32px" } }),
              lead("Every request is read personally. Tell us about you, your business and where your journey has taken you.", narrow(600)),
              small("Already asked? [Check where it stands](/apply/status)"),
              box([w("apply", {})], { d: { bw: "1px", bc: "#E3E6EA", radius: "8px", pad: "28px 28px 28px 28px", mar: "16px 0px 0px 0px" }, m: { pad: "20px 16px 20px 16px" } }),
            ],
          ],
          [
            40,
            [
              image(P.reader, "A member who reads invitation requests", { d: { imgh: "260px", radius: "6px" } }),
              h3("What happens next", { d: { mar: "12px 0px 0px 0px" } }),
              w("steps", {
                layout: "column",
                items: [
                  { title: "Review", text: "Your request is read personally." },
                  { title: "A conversation", text: "We may ask a few questions or invite you to an open evening." },
                  { title: "Welcome", text: "Once accepted, you complete your profile." },
                  { title: "Village Membership", text: "Membership begins when it is paid for, and your Circle and its WhatsApp group follow." },
                ],
              }),
              box(
                [w("quote", { text: "I moved to Lisbon knowing two people. Four months later I had a supplier, an accountant and somebody to have dinner with on a Tuesday.", name: "Inês Carvalho", role: "Lisbon Village", photo: P.ines }, { d: { size: "17px" } })],
                { d: { bg: "#0F1419", radius: "6px", pad: "26px 26px 26px 26px" } },
                { tone: "dark" }
              ),
              h3("Our Villages", { d: { size: "15px" } }),
              w("villages", { count: "8", layout: "list" }),
            ],
            { d: { gap: "16px" } },
          ],
        ]),
      ],
      { d: { pad: "56px 0px 104px 0px" } }
    ),
  ]);
}

// ------------------------------------------------------------------ the listing pages

function listing(o: {
  eyebrow?: string;
  title: string;
  intro: string;
  list: PbNode[];
  closing: [string, string, [string, string]];
}): PbDoc {
  return page([
    sec([...(o.eyebrow ? [eyebrow(o.eyebrow)] : []), h1(o.title, narrow(680)), lead(o.intro, narrow(560))], { d: { pad: "64px 0px 48px 0px", gap: "16px" } }),
    sec(o.list, { d: { pad: "0px 0px 96px 0px" } }),
    dark(
      [
        cols(
          [
            [60, [h2(o.closing[0]), body(o.closing[1], { d: { size: "16px", maxw: "460px" } })]],
            [40, [row([button(o.closing[2][0], o.closing[2][1], "mint")], { d: { justify: "end" }, m: { justify: "start" } })]],
          ],
          { d: { items: "center" } }
        ),
      ],
      { d: { pad: "72px 0px 72px 0px" } }
    ),
  ]);
}

export const SITE_PAGES: Record<string, () => PbDoc> = {
  home,
  how,
  membership,
  privacy: () => legal("privacy"),
  terms: () => legal("terms"),
  cookies: () => legal("cookies"),
  contact,
  apply,
  discover: () =>
    listing({
      eyebrow: "Discover",
      title: "Wherever you have landed, there is a Village for you.",
      intro: "Find the Villages, Circles and people building a business away from home.",
      list: [
        h2("Villages"),
        w("villages", { count: "8" }),
        head([h2("Events")], ulink("All events", "/events")),
        w("events", { count: "3" }),
        head([h2("Watch and listen")], ulink("Watch and Listen", "/watch")),
        w("watch", { count: "3" }),
        head([h2("Learning and business")], ulink("Businesses", "/businesses")),
        w("courses", { count: "3" }),
        w("businesses", { count: "6" }),
      ],
      closing: ["Your Circle is waiting to meet you.", "ExpatPreneurs is by invitation. Tell us who you are, and a person in your Village will read it.", ["Request your invitation", "/apply"]],
    }),
  villages: () =>
    listing({
      title: "Find your Village",
      intro: "Each Village is a local community of expat entrepreneurs in one city, connected to every other Village in the network.",
      list: [w("villages", { count: "24" })],
      closing: ["No Village in your city yet?", "Tell us where you are. New Villages open when there are enough members and trusted people ready to host them.", ["Suggest a city", "/villages/suggest"]],
    }),
  events: () =>
    listing({
      eyebrow: "Events",
      title: "Gatherings in every Village, and online.",
      intro: "Gatherings in every Village and online. Some are open to everyone; most are for members.",
      list: [h2("Coming up"), w("events", { count: "9", layout: "list" }), box([h2("Hear about the open ones."), body("Some gatherings are open to anybody. We will write when one is near you, and not otherwise."), w("newsletter", { source: "events" })], { d: { bw: "1px", bc: "#E3E6EA", radius: "8px", pad: "32px 32px 32px 32px", gap: "12px", maxw: "620px", mar: "24px 0px 0px 0px" } })],
      closing: ["Most events are for members.", "Every Village holds at least one gathering a month, and members can visit the others.", ["Request your invitation", "/apply"]],
    }),
  businesses: () =>
    listing({
      title: "Businesses",
      intro: "What members actually do, and which markets they already sell into.",
      list: [w("businesses", { count: "24" })],
      closing: ["Run a business abroad?", "Members can list their business here once they are in.", ["Request your invitation", "/apply"]],
    }),
  learning: () =>
    listing({
      title: "Learning",
      intro: "Short courses from members who have already done the thing, not from people who read about it.",
      list: [w("courses", { count: "12" }), box([h2("Teach in the network"), lead("Village Members can apply to become educators and earn from their workshops. ExpatPreneurs handles the payment and pays you your share.", narrow(620))], { d: { mar: "40px 0px 0px 0px", gap: "12px" } })],
      closing: ["Members pay less, and some courses are theirs alone", "Anyone can buy these. Members get the member price, and the courses written for the network.", ["Request your invitation", "/apply"]],
    }),
  media: () =>
    listing({
      title: "Media",
      intro: "Stories about members building a business away from home, and what they learned doing it.",
      list: [w("articles", { count: "12" }), box([h2("The newsletter", { d: { size: "28px" } }), body("Member stories and what is opening where, once a month."), w("newsletter", { source: "media" })], { d: { bg: "#F4F6F8", radius: "8px", pad: "32px 32px 32px 32px", gap: "12px", mar: "32px 0px 0px 0px" } })],
      closing: ["The people in these stories are members", "Membership is by invitation.", ["Request your invitation", "/apply"]],
    }),
  watch: () =>
    listing({
      eyebrow: "Watch and Listen",
      title: "Members talking about what building a business away from home actually takes.",
      intro: "Videos and podcast episodes from every Village.",
      list: [h2("Videos"), w("watch", { kind: "video", count: "6" }), h2("Latest episodes", { d: { mar: "32px 0px 0px 0px" } }), w("watch", { kind: "episode", count: "6", layout: "list" })],
      closing: ["Have a story the network should hear?", "New stories, videos, podcast episodes and events from every Village.", ["Tell us about it", "/contact?kind=press"]],
    }),
  members: () =>
    listing({
      title: "Members",
      intro: "People building a business away from home, in every Village.",
      list: [w("people", { count: "24" }), w("note", { tone: "ink", title: "Members see more than this", text: "What somebody is looking for, what they can help with, and how to reach them stay inside the platform." }, { d: { mar: "24px 0px 0px 0px" } })],
      closing: ["Meet them in your city.", "Membership is by invitation. Tell us who you are, and a person in your Village will read it.", ["Request your invitation", "/apply"]],
    }),
};
