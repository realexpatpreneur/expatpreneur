import type { ReactNode } from "react";
import Link from "next/link";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";

type Person = { id: string; full_name: string; headline?: string | null; avatar_url?: string | null; line?: string };

// The page of one Industry Group or one Pod: who they are, who is in it,
// who leads it, and the way in or out.
export function GroupLayout({
  back,
  kicker,
  status,
  name,
  about,
  cover,
  countLine,
  people,
  hiddenNote,
  action,
  lead,
  explainer,
}: {
  back: [string, string];
  kicker: string;
  status: string;
  name: string;
  about?: string | null;
  cover?: string | null;
  countLine: string;
  people: Person[];
  // Shown instead of the people when they are not to be seen yet.
  hiddenNote?: string | null;
  action: ReactNode;
  lead?: Person | null;
  explainer: { title: string; text: string };
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <>
      <section className="sec">
        <Link className="gp-back" href={back[0]}>
          <Ic name="back" />
          {back[1]}
        </Link>
        <div className="gp-hero">
          <div className={`gp-cover${cover ? "" : " gp-drawn"}`}>
            {cover ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={cover} alt="" />
            ) : (
              <span className="gp-mark">{initials}</span>
            )}
          </div>
          <div className="gp-text">
            <p className="gp-kick">
              {kicker}
              <span className={`gp-status${status === "open" ? " on" : ""}`}>
                {status === "open" ? "Open" : status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </p>
            <h1>{name}</h1>
            {about ? <p className="gp-about">{about}</p> : null}
            <div className="gp-row">
              {people.length ? (
                <span className="gp-faces">
                  {people.slice(0, 5).map((p) => (
                    <Av key={p.id} name={p.full_name} src={p.avatar_url ?? null} className="av-sm" />
                  ))}
                </span>
              ) : null}
              <span className="gp-count">{countLine}</span>
            </div>
            <div className="gp-action">{action}</div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="gp-grid">
          <div className="gp-main">
            <h2 className="gp-h">Who is in it</h2>
            {hiddenNote ? (
              <p className="gp-quiet">{hiddenNote}</p>
            ) : people.length === 0 ? (
              <p className="gp-quiet">Nobody yet. Being first is not a bad place to be.</p>
            ) : (
              <div className="gp-people">
                {people.map((p) => (
                  <Link className="gp-person" key={p.id} href={`/members/${p.id}`}>
                    <Av name={p.full_name} src={p.avatar_url ?? null} />
                    <span>
                      <b>{p.full_name}</b>
                      {p.line || p.headline ? <small>{p.line || p.headline}</small> : null}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <aside className="gp-side">
            {lead ? (
              <Link className="gp-lead" href={`/members/${lead.id}`}>
                <small>Led by</small>
                <span>
                  <Av name={lead.full_name} src={lead.avatar_url ?? null} />
                  <span>
                    <b>{lead.full_name}</b>
                    {lead.headline ? <em>{lead.headline}</em> : null}
                  </span>
                </span>
              </Link>
            ) : null}
            <div className="gp-explain">
              <b>{explainer.title}</b>
              <p>{explainer.text}</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
