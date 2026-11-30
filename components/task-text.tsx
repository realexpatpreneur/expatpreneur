// A test task's instructions, set out as they were written: a line on its
// own that names a section ("How to get there") becomes a heading, lines
// starting "1." become numbered steps, lines starting "- " become points,
// and anything else is a paragraph. Words in straight quotes, which are the
// names of buttons and fields on screen, are set in bold so they can be
// spotted while clicking around.

const SECTIONS = new Set([
  "Who you need to be",
  "Before you start",
  "How to get there",
  "What to do",
  "What to look at",
  "What to send back",
]);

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

type Block =
  | { kind: "head"; text: string }
  | { kind: "ol"; items: string[] }
  | { kind: "ul"; items: string[] }
  | { kind: "p"; text: string };

function parse(text: string): Block[] {
  const out: Block[] = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const last = out.at(-1);
    if (SECTIONS.has(line.replace(/:$/, ""))) {
      out.push({ kind: "head", text: line.replace(/:$/, "") });
    } else if (/^\d+\.\s+/.test(line)) {
      const item = line.replace(/^\d+\.\s+/, "");
      if (last?.kind === "ol") last.items.push(item);
      else out.push({ kind: "ol", items: [item] });
    } else if (/^[-•]\s+/.test(line)) {
      const item = line.replace(/^[-•]\s+/, "");
      if (last?.kind === "ul") last.items.push(item);
      else out.push({ kind: "ul", items: [item] });
    } else {
      out.push({ kind: "p", text: line });
    }
  }
  return out;
}

export function TaskText({ text, compact = false }: { text: string; compact?: boolean }) {
  const blocks = parse(text);
  return (
    <div className={`tx ${compact ? "tx-compact" : ""}`}>
      {blocks.map((b, i) => {
        if (b.kind === "head") return <h3 key={i}>{b.text}</h3>;
        if (b.kind === "ol")
          return (
            <ol key={i}>
              {b.items.map((t, j) => (
                <li key={j}>
                  <Words text={t} />
                </li>
              ))}
            </ol>
          );
        if (b.kind === "ul")
          return (
            <ul key={i}>
              {b.items.map((t, j) => (
                <li key={j}>
                  <Words text={t} />
                </li>
              ))}
            </ul>
          );
        return (
          <p key={i}>
            <Words text={b.text} />
          </p>
        );
      })}
    </div>
  );
}
