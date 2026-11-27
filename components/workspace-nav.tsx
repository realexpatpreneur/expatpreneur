"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";
import {
  SPACES,
  TABS,
  OTHER_WORKSPACES,
  WORKSPACE_START,
  type Space,
} from "@/components/spaces";

// The rail, the sidebar and the bottom tabs. It reads the address
// itself, so the page it wraps does not have to say where it is.
//
// The sidebar and the phone tabs fetch their pages in full ahead of the
// click, so opening one shows it straight away instead of a skeleton.
export function WorkspaceNav({
  kind,
  name,
  dark,
  avatar = null,
  sub,
  workspaces = ["member"],
  hidden = [],
}: {
  kind: string;
  name: string;
  dark: boolean;
  avatar?: string | null;
  // The line under the space's name. The member space says which
  // Village it is; the others keep saying ExpatPreneurs.
  sub?: string;
  // The workspaces this person's roles open. Only those are offered, so
  // a member is no longer shown Local Admin and Global team links that
  // would only send them back home.
  workspaces?: string[];
  // Pages left out of the menu, such as the Membership page while
  // payments are set aside.
  hidden?: string[];
}) {
  const path = usePathname() ?? "/";
  const spaces = (SPACES[kind] ?? SPACES.member).map((sp) => ({
    ...sp,
    items: sp.items.filter(([href]) => !hidden.includes(href)),
  }));

  const depth = (href: string) => (path === href ? 100 : path.startsWith(href + "/") ? href.length : 0);
  let here: Space = spaces[0];
  let best = 0;
  for (const sp of spaces) {
    for (const [href] of sp.items) {
      const d = depth(href);
      if (d > best) {
        best = d;
        here = sp;
      }
    }
  }

  // A page is current when the address is it or under it, unless a
  // longer item in the same menu matches better: Overview at /global no
  // longer lights up beside Requests at /global/requests.
  const under = (href: string) => path === href || path.startsWith(href + "/");
  const current = (href: string) =>
    under(href) &&
    !here.items.some(([other]) => other !== href && other.startsWith(href + "/") && under(other));
  const tabs = TABS[kind] ?? TABS.member;
  const others = OTHER_WORKSPACES.filter(([k]) => k !== kind && workspaces.includes(k));

  return (
    <>
      {spaces.length > 1 ? (
        <nav className="rail" aria-label="Spaces">
          <Link className="rail-mark" href={WORKSPACE_START[kind] ?? "/home"} title="ExpatPreneurs">
            <span className={`mark${dark ? " alt" : ""}`} aria-hidden="true">
              EP
            </span>
          </Link>
          {spaces.map((sp) => (
            <Link
              key={sp.id}
              className={`rail-tile ${sp === here ? "on" : ""}`}
              href={sp.items[0][0]}
              title={sp.label}
              aria-label={sp.label}
            >
              <Ic name={sp.icon} />
              <span className="rail-tip">{sp.label}</span>
            </Link>
          ))}
          <div className="rail-foot">
            <Link className="rail-tile rail-you" href="/me" title={name} aria-label={name}>
              <Av name={name} className="av-sm" src={avatar} />
            </Link>
          </div>
        </nav>
      ) : null}

      <aside className="mside">
        <div className="side-head">
          <span className="side-ic">
            <Ic name={here.icon} />
          </span>
          <div>
            <b>{here.label}</b>
            <span>{sub ?? "ExpatPreneurs"}</span>
          </div>
        </div>
        <nav className="side-nav">
          {here.items.map(([href, icon, label, count]) => (
            <Link
              key={href}
              className="nav"
              href={href}
              prefetch
              aria-current={current(href) ? "page" : undefined}
            >
              <Ic name={icon} />
              {label}
              {count ? <span className="count">{count}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="sidefoot">
          {others.length ? <span className="navlabel">Workspaces</span> : null}
          {others.map(([k, icon, label]) => (
            <Link key={k} className="nav" href={WORKSPACE_START[k]}>
              <Ic name={icon} />
              {label}
            </Link>
          ))}
          {kind === "member" ? (
            <Link className="nav" href="/settings">
              <Ic name="gear" />
              Settings
            </Link>
          ) : null}
        </div>
      </aside>

      <nav className="mtabs">
        {tabs.map(([href, icon, label, count]) => (
          <Link key={href} href={href} prefetch aria-current={current(href) ? "page" : undefined}>
            <Ic name={icon} />
            {label}
            {count ? <span className="count">{count}</span> : null}
          </Link>
        ))}
      </nav>
    </>
  );
}