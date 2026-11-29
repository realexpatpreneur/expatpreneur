// An article's body is plain text. A blank line starts a new paragraph,
// and a paragraph that starts "## " is a section heading.
export function ArticleBody({ text, headingStyle }: { text: string; headingStyle?: React.CSSProperties }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) =>
        block.startsWith("## ") ? (
          <h2
            key={i}
            style={{
              margin: i === 0 ? "0 0 12px" : "40px 0 12px",
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "-.02em",
              lineHeight: 1.25,
              color: "#0F1419",
              whiteSpace: "normal",
              ...headingStyle,
            }}
          >
            {block.slice(3)}
          </h2>
        ) : (
          <p key={i} style={{ margin: 0, marginTop: i === 0 ? 0 : 18, whiteSpace: "pre-wrap" }}>
            {block}
          </p>
        )
      )}
    </>
  );
}
