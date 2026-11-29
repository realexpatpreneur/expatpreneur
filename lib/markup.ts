// The written text people save is kept as plain text with a few marks,
// so it stays readable anywhere and nothing is lost if the editor changes.
// People never type those marks themselves: the editor writes them.
//
// Two house styles exist, because they grew up separately:
//   "prose"  courses and lessons, shown by components/prose.tsx
//            ## heading   ### smaller heading   - point   1. step
//            **bold**   *italic*   [words](https://link)
//            a blank line between paragraphs, a single line break kept
//   "page"   wording on the public pages, shown by pageToHtml below
//            # heading   ## smaller heading   - point
//            **bold**   _italic_   [words](https://link or /page)
//            every line is its own paragraph

export type Dialect = "prose" | "page";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Public page wording to HTML. Every value is escaped before any mark is applied.
export function pageToHtml(md: string) {
  const lines = esc(md).split("\n");
  const out: string[] = [];
  let list = false;

  const inline = (s: string) =>
    s
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/_([^_]+)_/g, "<i>$1</i>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2">$1</a>');

  for (const raw of lines) {
    const l = raw.trim();
    if (l.startsWith("- ")) {
      if (!list) {
        out.push("<ul>");
        list = true;
      }
      out.push(`<li>${inline(l.slice(2))}</li>`);
      continue;
    }
    if (list) {
      out.push("</ul>");
      list = false;
    }
    if (!l) continue;
    if (l.startsWith("## ")) out.push(`<h3>${inline(l.slice(3))}</h3>`);
    else if (l.startsWith("# ")) out.push(`<h2>${inline(l.slice(2))}</h2>`);
    else out.push(`<p>${inline(l)}</p>`);
  }
  if (list) out.push("</ul>");
  return out.join("");
}

// Course and lesson text to HTML, read the same way components/prose.tsx reads it.
export function proseToHtml(md: string) {
  const inline = (s: string) =>
    esc(s)
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\*([^*]+)\*/g, "<i>$1</i>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');

  return (md ?? "")
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith("### ")) return `<h3>${inline(block.slice(4))}</h3>`;
      if (block.startsWith("## ")) return `<h2>${inline(block.slice(3))}</h2>`;
      const lines = block.split("\n");
      if (lines.every((l) => /^[-*] /.test(l.trim())))
        return `<ul>${lines.map((l) => `<li><p>${inline(l.trim().slice(2))}</p></li>`).join("")}</ul>`;
      if (lines.every((l) => /^\d+[.)] /.test(l.trim())))
        return `<ol>${lines.map((l) => `<li><p>${inline(l.trim().replace(/^\d+[.)] /, ""))}</p></li>`).join("")}</ol>`;
      return `<p>${lines.map(inline).join("<br>")}</p>`;
    })
    .join("");
}

export function toEditorHtml(md: string, dialect: Dialect) {
  return dialect === "page" ? pageToHtml(md) : proseToHtml(md);
}

// The editor's document, as Tiptap hands it over.
type Mark = { type: string; attrs?: Record<string, unknown> };
export type DocNode = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Mark[];
  content?: DocNode[];
};

function inlineText(nodes: DocNode[] | undefined, dialect: Dialect, breakAs: string) {
  const it = dialect === "page" ? "_" : "*";
  let out = "";
  let link: { href: string; label: string } | null = null;
  const flush = () => {
    if (link) out += link.label.trim() ? `[${link.label}](${link.href})` : "";
    link = null;
  };

  for (const n of nodes ?? []) {
    if (n.type === "hardBreak") {
      flush();
      out += breakAs;
      continue;
    }
    if (n.type !== "text" || !n.text) continue;
    const marks = n.marks ?? [];
    const href = marks.find((m) => m.type === "link")?.attrs?.href as string | undefined;
    if (href) {
      // A link shows its words plainly: the reader styles it as a link.
      if (link && link.href === href) link.label += n.text;
      else {
        flush();
        link = { href, label: n.text };
      }
      continue;
    }
    flush();
    // Marks go around the words, never around the spaces next to them.
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(n.text)!;
    let core = m[2];
    if (core) {
      if (marks.some((x) => x.type === "bold")) core = `**${core}**`;
      else if (marks.some((x) => x.type === "italic")) core = `${it}${core}${it}`;
    }
    out += m[1] + core + m[3];
  }
  flush();
  return out;
}

// Every item of a list, nested lists brought up to the same level,
// since neither house style has lists inside lists.
function listItems(list: DocNode, dialect: Dialect): string[] {
  const out: string[] = [];
  for (const item of list.content ?? []) {
    for (const child of item.content ?? []) {
      if (child.type === "bulletList" || child.type === "orderedList") out.push(...listItems(child, dialect));
      else {
        const t = inlineText(child.content, dialect, " ").trim();
        if (t) out.push(t);
      }
    }
  }
  return out;
}

export function fromEditor(doc: DocNode, dialect: Dialect) {
  const blocks: string[] = [];
  const h2 = dialect === "page" ? "# " : "## ";
  const h3 = dialect === "page" ? "## " : "### ";

  for (const node of doc.content ?? []) {
    if (node.type === "heading") {
      const t = inlineText(node.content, dialect, " ").trim();
      if (t) blocks.push((node.attrs?.level === 3 ? h3 : h2) + t);
    } else if (node.type === "bulletList") {
      const items = listItems(node, dialect);
      if (items.length) blocks.push(items.map((t) => `- ${t}`).join("\n"));
    } else if (node.type === "orderedList") {
      const items = listItems(node, dialect);
      if (items.length)
        blocks.push(items.map((t, i) => (dialect === "page" ? `- ${t}` : `${i + 1}. ${t}`)).join("\n"));
    } else {
      const t = inlineText(node.content, dialect, dialect === "page" ? "\n" : "\n").trim();
      if (t) blocks.push(t);
    }
  }
  return blocks.join("\n\n");
}
