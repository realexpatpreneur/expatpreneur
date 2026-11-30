import type { PbDoc } from "./types";
import { w, box, row, page, sec } from "./build";
import { SITE_PAGES } from "./site-pages";

// What a page holds the first time it opens in the builder: the site's own
// pages, rebuilt from widgets so they look as they do now and every word
// can be changed. Nothing here is public until it is published.

function header(): PbDoc {
  return page(
    [
      sec(
        [
          row(
            [
              w("logo", {}),
              w("menu", { menu: "header", dir: "row", phone: true }, { d: { mar: "0px 0px 0px 12px" } }),
              box([w("account", { search: true })], { d: { dir: "row", justify: "end", items: "center", gap: "12px" } }),
              w("phonemenu", {}),
            ],
            { d: { justify: "between", items: "center", gap: "28px", wrap: "nowrap" }, m: { gap: "12px" } }
          ),
        ],
        {
          d: { pad: "14px 0px 14px 0px", bg: "rgba(255,255,255,.94)", bw: "0px 0px 1px 0px", bc: "#E3E6EA" },
          t: { pad: "12px 0px 12px 0px" },
          m: { pad: "10px 0px 10px 0px" },
        },
        { tag: "div" }
      ),
    ],
    { sticky: true }
  );
}

function footer(): PbDoc {
  const col = (menuName: string, title: string) => w("menu", { menu: menuName, dir: "column", title });
  return page([
    sec(
      [
        row(
          [
            box(
              [
                w("logo", { tone: "light" }),
                w("text", { body: "A curated network of expat entrepreneurs. Local enough to belong, global enough to grow, and human enough to matter.", look: "small" }, { d: { maxw: "380px" } }),
                w("social", {}),
              ],
              { d: { gap: "16px", width: "45%" }, m: { width: "100%" } }
            ),
            box(
              [
                w("heading", { text: "The monthly newsletter", look: "h4", tag: "p" }),
                w("text", { body: "New stories, videos, podcast episodes and events from every Village.", look: "small" }),
                w("newsletter", { source: "footer" }),
              ],
              { d: { gap: "10px", width: "40%" }, m: { width: "100%" } }
            ),
          ],
          { d: { justify: "between", items: "start", gap: "40px", pad: "0px 0px 40px 0px", bw: "0px 0px 1px 0px", bc: "rgba(255,255,255,.12)" }, m: { dir: "column" } }
        ),
        row(
          [
            col("footer_explore", "Explore"),
            col("footer_villages", "Villages"),
            col("footer_marketplace", "Marketplace"),
            col("footer_stories", "Stories"),
            col("footer_company", "Company"),
          ],
          { d: { justify: "between", items: "start", gap: "32px", wrap: "wrap", pad: "40px 0px 40px 0px" }, m: { dir: "column", gap: "28px" } }
        ),
        row(
          [w("smallprint", {}), w("menu", { menu: "legal", dir: "row" })],
          { d: { justify: "between", gap: "16px", pad: "24px 0px 0px 0px", bw: "1px 0px 0px 0px", bc: "rgba(255,255,255,.12)" }, m: { dir: "column", items: "start" } }
        ),
      ],
      { d: { pad: "72px 0px 40px 0px", bg: "#0F1419", gap: "0px" }, m: { pad: "48px 0px 32px 0px" } },
      { tag: "footer", tone: "dark" }
    ),
  ]);
}

export function startingDoc(slug: string): PbDoc | null {
  if (slug === "site-header") return header();
  if (slug === "site-footer") return footer();
  const make = SITE_PAGES[slug];
  return make ? make() : null;
}
