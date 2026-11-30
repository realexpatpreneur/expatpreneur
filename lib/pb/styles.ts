import type { Device, NodeStyle, PbNode } from "./types";

// How a node's look turns into CSS. Each node gets its own class
// (.pb-n-<id>) and its rules are written three times: for every screen,
// then for tablets and phones inside container queries on the page, so
// the editor's tablet and phone views behave exactly like a real tablet
// and phone.

export const BREAK: Record<Exclude<Device, "d">, number> = { t: 1024, m: 767 };

export const COLOURS: [string, string][] = [
  ["#0F1419", "Ink"],
  ["#3B4650", "Text"],
  ["#6B7683", "Muted"],
  ["#B9C3CD", "Dim"],
  ["#E3E6EA", "Line"],
  ["#F4F6F8", "Wash"],
  ["#FFFFFF", "White"],
  ["#4074AE", "Blue"],
  ["#A8DCD1", "Mint"],
  ["#2F8F77", "Green"],
  ["#F2A65A", "Sun"],
  ["#1F3A5F", "Navy"],
];

const SHADOWS: Record<string, string> = {
  soft: "0 10px 30px rgba(15,20,25,.08)",
  deep: "0 24px 60px rgba(15,20,25,.18)",
  lift: "0 4px 0 #0F1419",
  mint: "0 4px 0 #A8DCD1",
};

const JUSTIFY: Record<string, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around",
};
const ALIGN: Record<string, string> = {
  stretch: "stretch",
  start: "flex-start",
  center: "center",
  end: "flex-end",
};

// Which part of a widget the box and type settings land on. Most land on
// the widget itself; a button's land on the button, an image's border on
// the picture.
export const TARGETS: Record<string, { box?: string; text?: string; hover?: string }> = {
  button: { box: " .pb-btn", text: " .pb-btn", hover: " .pb-btn:hover" },
  image: { box: " .pb-img" },
  heading: { text: " .pb-t" },
  text: { text: " .pb-t" },
  icon: { text: " .pb-ic" },
};

const clean = (v: string) => v.replace(/[;{}<>]/g, "").trim();
const url = (v: string) => (/^(https?:\/\/|\/)[^\s"'()]*$/.test(v.trim()) ? v.trim() : "");

type Rules = Record<string, string[]>;

function add(rules: Rules, selector: string, decl: string) {
  (rules[selector] ??= []).push(decl);
}

function rulesFor(node: PbNode, values: Record<string, string>, editing: boolean): Rules {
  const r: Rules = {};
  const me = `.pb-root .pb-n-${node.id}`;
  const t = TARGETS[node.type] ?? {};
  const box = `${me}${t.box ?? ""}`;
  const text = t.text ? `${me}${t.text}` : me;
  const v = (k: string) => (values[k] !== undefined && values[k] !== "" ? clean(values[k]) : "");

  // Layout of what is inside a container.
  if (node.type === "container") {
    const inner = `${me} > .pb-in`;
    if (v("dir")) {
      add(r, inner, `flex-direction:${v("dir") === "row" ? "row" : "column"}`);
      if (v("dir") === "row") {
        // Columns share the row; widgets keep their own width.
        add(r, `${inner} > .pb-c`, "flex:var(--pb-grow,1) 1 var(--pb-w,0%);min-width:0");
        add(r, `${inner} > .pb-w`, "flex:var(--pb-grow,0) 1 var(--pb-w,auto);min-width:0");
      } else {
        add(r, `${inner} > *`, "flex:0 0 auto;width:auto;max-width:100%");
        // Columns stacked one under another take the full width.
        add(r, `${inner} > .pb-c`, "align-self:stretch");
      }
    }
    if (v("justify")) add(r, inner, `justify-content:${JUSTIFY[v("justify")] ?? "flex-start"}`);
    if (v("items")) add(r, inner, `align-items:${ALIGN[v("items")] ?? "stretch"}`);
    if (v("gap")) add(r, inner, `gap:${v("gap")}`);
    if (v("wrap")) add(r, inner, `flex-wrap:${v("wrap") === "wrap" ? "wrap" : "nowrap"}`);
    if (v("inner")) add(r, inner, `max-width:${v("inner")}`);
    if (v("minh")) add(r, inner, `min-height:${v("minh")}`);
  } else if (v("minh")) add(r, box, `min-height:${v("minh")}`);

  // Size within a row: a column's share of the width.
  if (v("width")) {
    add(r, me, `--pb-w:${v("width")};--pb-grow:0`);
    add(r, `${me}.pb-free`, `width:${v("width")}`);
  }
  if (v("maxw")) add(r, me, `max-width:${v("maxw")}`);
  if (v("grow") === "1") add(r, me, "flex-grow:1");
  if (v("self")) add(r, me, `align-self:${ALIGN[v("self")] ?? "auto"}`);

  // Spacing.
  if (v("pad")) add(r, node.type === "button" ? me : box, `padding:${v("pad")}`);
  if (v("mar")) add(r, me, `margin:${v("mar")}`);

  // Background.
  if (v("bg")) add(r, box, `background-color:${v("bg")}`);
  if (v("bgImg") && url(values.bgImg)) {
    add(r, box, `background-image:url("${url(values.bgImg)}")`);
    add(r, box, `background-size:${v("bgSize") || "cover"}`);
    add(r, box, `background-position:${v("bgPos") || "center"}`);
    add(r, box, "background-repeat:no-repeat");
  }
  if (v("overlay")) {
    add(r, `${box}::before`, `content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:${v("overlay")};opacity:${(Number(v("overlayOp") || 50) / 100).toFixed(2)}`);
    add(r, box, "position:relative;isolation:isolate");
    add(r, `${box} > *`, "position:relative");
  }

  // Border, corners, shadow.
  if (v("bw")) {
    add(r, box, `border-style:${v("bs") || "solid"};border-width:${v("bw")};border-color:${v("bc") || "#E3E6EA"}`);
  } else if (v("bc")) add(r, box, `border-color:${v("bc")}`);
  if (v("radius")) {
    add(r, box, `border-radius:${v("radius")}`);
    if (node.type === "container" || node.type === "image") add(r, box, "overflow:hidden");
  }
  if (v("shadow") && SHADOWS[v("shadow")]) add(r, box, `box-shadow:${SHADOWS[v("shadow")]}`);

  // Type.
  if (v("size")) add(r, text, `font-size:${v("size")}`);
  if (v("weight")) add(r, text, `font-weight:${v("weight")}`);
  if (v("lh")) add(r, text, `line-height:${v("lh")}`);
  if (v("ls")) add(r, text, `letter-spacing:${v("ls")}`);
  if (v("transform")) add(r, text, `text-transform:${v("transform")}`);
  if (v("font")) add(r, text, `font-family:${v("font") === "serif" ? "'Playfair Display', Georgia, serif" : "Inter, system-ui, sans-serif"}`);
  if (v("italic")) add(r, text, `font-style:${v("italic") === "1" ? "italic" : "normal"}`);
  if (v("color")) {
    add(r, text, `color:${v("color")}`);
    if (text !== me) add(r, me, `color:${v("color")}`);
  }
  if (v("align")) {
    add(r, me, `text-align:${v("align")}`);
    if (node.type === "button" || node.type === "icon" || node.type === "image" || node.type === "faces")
      add(r, me, `justify-content:${v("align") === "center" ? "center" : v("align") === "right" ? "flex-end" : "flex-start"}`);
  }

  // Hover, for buttons and boxes.
  const hover = `${me}${t.hover ?? ":hover"}`;
  if (v("hbg")) add(r, hover, `background-color:${v("hbg")}`);
  if (v("hcolor")) add(r, hover, `color:${v("hcolor")}`);
  if (v("hbc")) add(r, hover, `border-color:${v("hbc")}`);

  // Sizes that only some widgets understand.
  if (v("isize")) add(r, `${me} .pb-ic svg, ${me} .pb-ic`, `width:${v("isize")};height:${v("isize")}`);
  if (v("icolor")) add(r, `${me} .pb-ic`, `color:${v("icolor")}`);
  if (v("ibg")) add(r, `${me} .pb-ic`, `background:${v("ibg")}`);
  if (v("imgh")) add(r, `${me} .pb-img img, ${me} .pb-img`, `height:${v("imgh")};object-fit:cover`);

  // Placed freely inside the container around it.
  if (v("pos")) {
    add(r, me, `position:${v("pos") === "sticky" ? "sticky" : v("pos") === "static" ? "relative" : "absolute"}`);
    if (v("pos") === "absolute") add(r, me, "z-index:2");
    if (v("pos") === "static") add(r, me, "top:auto;right:auto;bottom:auto;left:auto;width:auto");
  }
  (["top", "right", "bottom", "left"] as const).forEach((k) => {
    if (v(k) && v("pos") !== "static") add(r, me, `${k}:${v(k)}`);
  });
  if (v("w")) add(r, me, `width:${v("w")}`);

  if (v("op")) add(r, me, `opacity:${(Number(v("op")) / 100).toFixed(2)}`);
  if (v("z")) add(r, me, `${v("pos") ? "" : "position:relative;"}z-index:${Number(v("z")) || 0}`);
  if (v("hide") === "1") add(r, me, editing ? "opacity:.28;filter:grayscale(1)" : "display:none!important");

  return r;
}

function write(rules: Rules) {
  return Object.entries(rules)
    .map(([sel, decls]) => `${sel}{${decls.join(";")}}`)
    .join("");
}

// The whole page's CSS, for every node.
export function pageCss(nodes: PbNode[], editing = false): string {
  const out: Record<Device, string[]> = { d: [], t: [], m: [] };
  const ranged: string[] = [];
  const visit = (n: PbNode) => {
    const style: NodeStyle = n.style ?? {};
    (["d", "t", "m"] as Device[]).forEach((dev) => {
      const values = style[dev];
      if (values && Object.keys(values).length) out[dev].push(write(rulesFor(n, values, editing)));
    });
    // Columns in a grid apply to their own screen only, so a grid set to
    // four across on a computer still drops to two on a tablet and one
    // on a phone unless those are set too.
    (["d", "t", "m"] as Device[]).forEach((dev) => {
      const cols = Number(style[dev]?.cols);
      if (!cols) return;
      const range = dev === "d" ? "(min-width:1025px)" : dev === "t" ? "(min-width:768px) and (max-width:1024px)" : "(max-width:767px)";
      ranged.push(`@container pb ${range}{.pb-root .pb-n-${n.id} .pb-grid{grid-template-columns:repeat(${Math.max(1, Math.min(6, cols))},minmax(0,1fr))!important}}`);
    });
    // Entrance motion is set once, for every screen.
    const anim = style.d?.anim;
    if (anim && anim !== "none" && !editing)
      out.d.push(`.pb-root .pb-n-${n.id}{animation:pb-${clean(anim)} .8s cubic-bezier(.2,.7,.2,1) both;animation-timeline:view();animation-range:entry 5% cover 30%}`);
    (n.kids ?? []).forEach(visit);
  };
  nodes.forEach(visit);
  return [
    out.d.join(""),
    out.t.length ? `@container pb (max-width:${BREAK.t}px){${out.t.join("")}}` : "",
    out.m.length ? `@container pb (max-width:${BREAK.m}px){${out.m.join("")}}` : "",
    ranged.join(""),
  ].join("");
}
