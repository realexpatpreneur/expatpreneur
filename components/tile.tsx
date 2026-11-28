import Link from "next/link";
import type { ReactNode } from "react";
import { Ic } from "@/components/icon";
import { tintFor, initialsOf } from "@/components/design/parts";

// The card for anything listed in a grid in the workspace: a business,
// a resource, an Industry Group, a Pod. A mark at the top (a logo, the
// initials on the name's own tint, or an icon for the kind), the title,
// a line about it, and a foot with where it is and who is behind it.

export function Tile({
  href,
  external,
  mark,
  kicker,
  title,
  text,
  foot,
  people,
}: {
  href: string;
  external?: boolean;
  mark: ReactNode;
  kicker?: ReactNode;
  title: string;
  text?: string | null;
  foot?: ReactNode;
  people?: { name: string; src?: string | null }[];
}) {
  const body = (
    <>
      <div className="tile-top">
        {mark}
        {kicker ? <span className="tile-kicker">{kicker}</span> : null}
      </div>
      <h3 className="tile-title">{title}</h3>
      {text ? <p className="tile-text">{text}</p> : null}
      <div className="tile-foot">
        {people?.length ? (
          <span className="tile-faces">
            {people.slice(0, 3).map((p) =>
              p.src ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img key={p.name} src={p.src} alt="" />
              ) : (
                <i key={p.name} style={{ background: tintFor(p.name) }}>
                  {initialsOf(p.name)}
                </i>
              )
            )}
          </span>
        ) : null}
        <span className="tile-meta">{foot}</span>
        <span className="tile-go" aria-hidden="true">
          <Ic name={external ? "external" : "arrowr"} />
        </span>
      </div>
    </>
  );

  return external ? (
    <a className="tile" href={href} target="_blank" rel="noreferrer">
      {body}
    </a>
  ) : (
    <Link className="tile" href={href} prefetch={false}>
      {body}
    </Link>
  );
}

// A logo, or the name's initials on its own tint.
export function Monogram({ name, src }: { name: string; src?: string | null }) {
  return src ? (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img className="tile-mark" src={src} alt="" />
  ) : (
    <span className="tile-mark" style={{ background: tintFor(name) }}>
      {initialsOf(name)}
    </span>
  );
}

// An icon on a quiet square, coloured by what kind of thing it is.
export function KindMark({ icon, tone }: { icon: string; tone: "blue" | "sun" | "pink" | "mint" | "ink" }) {
  return (
    <span className={`tile-mark tile-mark-ic tone-${tone}`}>
      <Ic name={icon} />
    </span>
  );
}

// The top of a list page: the title and one line on the left, the main
// action on the right.
export function PageTop({
  title,
  lead,
  action,
}: {
  title: string;
  lead?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="ws-head">
      <div>
        <h1>{title}</h1>
        {lead ? <p>{lead}</p> : null}
      </div>
      {action ? <div className="ws-head-act">{action}</div> : null}
    </header>
  );
}
