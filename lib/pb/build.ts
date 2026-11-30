import { make } from "./widgets";
import type { NodeStyle, PbDoc, PbNode, Props, StyleValues } from "./types";

// Short hands for writing pages in code: the starter templates and the
// site's own pages as they first open in the builder.

type Looks = { d?: StyleValues; t?: StyleValues; m?: StyleValues };

function styled(node: PbNode, looks?: Looks): PbNode {
  if (!looks) return node;
  const style: NodeStyle = { ...(node.style ?? {}) };
  (["d", "t", "m"] as const).forEach((k) => {
    if (looks[k]) style[k] = { ...(style[k] ?? {}), ...looks[k] };
  });
  return { ...node, style };
}

// A widget.
export const w = (type: string, props: Props = {}, looks?: Looks) => styled(make(type, props), looks);

// A container inside the page: a column, a card, a row of buttons.
export function box(kids: PbNode[], looks?: Looks, props: Props = {}): PbNode {
  const n = make("container", { width: "full", tag: "div", ...props });
  n.kids = kids;
  return styled(n, looks);
}

// A row whose children sit side by side, stacking on phones.
export function row(kids: PbNode[], looks: Looks = {}, props: Props = {}): PbNode {
  return box(kids, { d: { dir: "row", gap: "16px", items: "center", wrap: "wrap", ...(looks.d ?? {}) }, t: looks.t, m: looks.m }, props);
}

// Columns: each a container with a share of the width.
export function cols(parts: [number, PbNode[], Looks?][], looks: Looks = {}): PbNode {
  return box(
    parts.map(([width, kids, own]) => box(kids, { d: { width: `${width}%`, gap: "16px", ...(own?.d ?? {}) }, t: own?.t, m: own?.m })),
    { d: { dir: "row", gap: "56px", ...(looks.d ?? {}) }, t: { gap: "32px", ...(looks.t ?? {}) }, m: { dir: "column", gap: "32px", ...(looks.m ?? {}) } }
  );
}

// A section across the page.
export function sec(kids: PbNode[], looks: Looks = {}, props: Props = {}): PbNode {
  const n = make("container", { width: "boxed", tag: "section", ...props });
  n.kids = kids;
  return styled(n, {
    d: { pad: "96px 0px 96px 0px", gap: "24px", ...(looks.d ?? {}) },
    t: { pad: "72px 0px 72px 0px", ...(looks.t ?? {}) },
    m: { pad: "56px 0px 56px 0px", ...(looks.m ?? {}) },
  });
}

export const dark = (kids: PbNode[], looks: Looks = {}) => sec(kids, { ...looks, d: { bg: "#0F1419", ...(looks.d ?? {}) } }, { tone: "dark" });
export const washed = (kids: PbNode[], looks: Looks = {}) =>
  sec(kids, { ...looks, d: { bg: "#F4F6F8", bw: "1px", bc: "#E3E6EA", ...(looks.d ?? {}) } });

export const page = (nodes: PbNode[], settings: PbDoc["settings"] = {}): PbDoc => ({ v: 1, nodes, settings });

// Common pieces.
export const eyebrow = (text: string, looks?: Looks) => w("heading", { text, look: "eyebrow", tag: "p" }, looks);
export const h1 = (text: string, looks?: Looks) => w("heading", { text, look: "h1", tag: "h1" }, looks);
export const display = (text: string, looks?: Looks) => w("heading", { text, look: "display", tag: "h1" }, looks);
export const h2 = (text: string, looks?: Looks) => w("heading", { text, look: "h2", tag: "h2" }, looks);
export const h3 = (text: string, looks?: Looks) => w("heading", { text, look: "h3", tag: "h3" }, looks);
export const lead = (body: string, looks?: Looks) => w("text", { body, look: "lead" }, looks);
export const body = (text: string, looks?: Looks) => w("text", { body: text, look: "body" }, looks);
export const small = (text: string, looks?: Looks) => w("text", { body: text, look: "small" }, looks);
export const button = (label: string, href: string, look = "dark", arrow = true, size = "md") => w("button", { label, href, look, arrow, size });
export const buttons = (...b: PbNode[]) => row(b, { d: { gap: "12px", mar: "12px 0px 0px 0px" } });
export const image = (src: string, alt: string, looks?: Looks, props: Props = {}) => w("image", { src, alt, ...props }, looks);
export const spacer = (height: number) => w("spacer", { height: String(height) });
// The widest a line of words may run, in pixels.
export const narrow = (px: number) => ({ d: { maxw: `${px}px` } });
