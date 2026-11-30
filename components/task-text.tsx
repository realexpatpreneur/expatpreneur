import { Ic } from "@/components/icon";

// A test task, set out so a tester can follow it at a glance. The
// instructions are written in named sections ("How to get there", "What
// to do"...). Who the task is for and what should happen sit together at
// the top; every other section is its own block with an icon and a heading,
// with room between them. Numbered lines become numbered steps, lines
// starting "- " become points, and words in straight quotes (the names of
// buttons and fields on screen) are set in bold.

const SECTIONS: Record<string, string> = {
  "Who you need to be": "user",
  "Before you start": "info",
  "How to get there": "pin",
  "What to do": "list",
  "What to look at": "eye",
  "What to send back": "send",
};

function Words({ text }: { text: string }) {
  const parts = text.split(/("[^"\n]{1,80}")/g);
  return (
    <>
      {parts.map((p, i) =>
        /^"[^"]+"$/.test(p) ? (
          <b className="tx-ui" key={i}>
            {p.slice(1, -1)}
          </b>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

type Block = { kind: "ol" | "ul"; items: string[] } | { kind: "p"; text: string };
type Section = { title: string; blocks: Block[] };

function parse(text: string): Section[] {
  const out: Section[] = [];
  let here: Section = { title: "", blocks: [] };
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const head = line.replace(/:$/, "");
    if (SECTIONS[head]) {
      if (here.title || here.blocks.length) out.push(here);
      here = { title: head, blocks: [] };
      continue;
    }
    const last = here.blocks.at(-1);
    if (/^\d+\.\s+/.test(line)) {
      const item = line.replace(/^\d+\.\s+/, "");
      if (last?.kind === "ol") last.items.push(item);
      else here.blocks.push({ kind: "ol", items: [item] });
    } else if (/^[-•]\s+/.test(line)) {
      const item = line.replace(/^[-•]\s+/, "");
      if (last?.kind === "ul") last.items.push(item);
      else here.blocks.push({ kind: "ul", items: [item] });
    } else {
      here.blocks.push({ kind: "p", text: line });
    }
  }
  if (here.title || here.blocks.length) out.push(here);
  return out;
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.kind === "p")
          return (
            <p key={i}>
              <Words text={b.text} />
            </p>
          );
        const List = b.kind === "ol" ? "ol" : "ul";
        return (
          <List key={i}>
            {b.items.map((t, j) => (
              <li key={j}>
                <Words text={t} />
              </li>
            ))}
          </List>
        );
      })}
    </>
  );
}

export function TaskText({
  text,
  expected,
  compact = false,
}: {
  text: string;
  expected?: string | null;
  compact?: boolean;
}) {
  const sections = parse(text);
  const who = sections.find((s) => s.title === "Who you need to be");
  const rest = sections.filter((s) => s !== who);

  return (
    <div className={`tx ${compact ? "tx-compact" : ""}`}>
      {who || expected ? (
        <div className="tx-top">
          {who ? (
            <div className="tx-who">
              <span className="tx-top-ic">
                <Ic name="user" />
              </span>
              <div>
                <small>Who you need to be</small>
                <Blocks blocks={who.blocks} />
              </div>
            </div>
          ) : null}
          {expected ? (
            <div className="tx-goal">
              <span className="tx-top-ic">
                <Ic name="flag" />
              </span>
              <div>
                <small>What should happen</small>
                <p>{expected}</p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {rest.map((s, i) => (
        <section className="tx-sec" key={`${s.title}-${i}`}>
          {s.title ? (
            <header>
              <span className="tx-ic">
                <Ic name={SECTIONS[s.title] ?? "info"} />
              </span>
              <h3>{s.title}</h3>
            </header>
          ) : null}
          <div className="tx-body">
            <Blocks blocks={s.blocks} />
          </div>
        </section>
      ))}
    </div>
  );
}
