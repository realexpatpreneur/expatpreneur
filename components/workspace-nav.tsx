"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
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

// The sidebar and the bottom tabs. It reads the address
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

  // The workspace you are in, as the switcher names it.
  const thisName =
    OTHER_WORKSPACES.find(([k]) => k === kind)?.[2] ?? "Member space";

  // The switcher closes when you click away from it or open a page.
  const switcher = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (switcher.current) switcher.current.open = false;
  }, [path]);
  useEffect(() => {
    const away = (e: MouseEvent) => {
      const el = switcher.current;
      if (el?.open && !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("click", away);
    return () => document.removeEventListener("click", away);
  }, []);

  // You is the person at the foot of the menu, so it is not a group too.
  const groups = spaces.filter((sp) => sp.id !== "you");

  const item = ([href, icon, label, count]: (typeof here.items)[number]) => (
    <Link
      key={href}
      className="nav"
      href={href}
      prefetch
      aria-current={current(href) ? "page" : undefined}
    >
      <Ic name={icon} />
      <span className="nav-t">{label}</span>
      {count ? <span className="count">{count}</span> : null}
    </Link>
  );

  return (
    <>
      <aside className="mside ws-side">
        {/* Only people with more than one workspace get a switcher; for
            everyone else the name is simply the way home. */}
        {others.length ? (
          <details className="ws-switch" ref={switcher}>
            <summary>
              <span className={`mark${dark ? " alt" : ""}`} aria-hidden="true">
                EP
              </span>
              <span className="ws-switch-t">
                <b>ExpatPreneurs</b>
                <small>{sub ?? thisName}</small>
              </span>
              <Ic name="chevd" />
            </summary>
            <div className="ws-menu">
              <span className="ws-menu-l">Workspaces</span>
              <Link className="ws-menu-i on" href={WORKSPACE_START[kind] ?? "/home"}>
                {thisName}
                <Ic name="check" />
              </Link>
              {others.map(([k, , label]) => (
                <Link key={k} className="ws-menu-i" href={WORKSPACE_START[k]}>
                  {label}
                </Link>
              ))}
              <i />
              <Link className="ws-menu-i" href="/">
                The website
                <Ic name="external" />
              </Link>
            </div>
          </details>
        ) : (
          <Link className="ws-switch ws-brand" href={WORKSPACE_START[kind] ?? "/home"}>
            <span className={`mark${dark ? " alt" : ""}`} aria-hidden="true">
              EP
            </span>
            <span className="ws-switch-t">
              <b>ExpatPreneurs</b>
              <small>{sub ?? thisName}</small>
            </span>
          </Link>
        )}

        <nav className="ws-groups" aria-label="Pages">
          {groups.map((sp, i) =>
            groups.length > 1 ? (
              <details key={sp.id} className="ws-group" open={i === 0 || sp === here}>
                <summary>
                  <span className="ws-group-l">{sp.label}</span>
                  <span className="ws-group-n" aria-label={`${sp.items.length} pages`}>
                    {sp.items.length}
                  </span>
                  <Ic name="chevd" />
                </summary>
                <div className="side-nav">{sp.items.map(item)}</div>
              </details>
            ) : (
              <div key={sp.id} className="side-nav">
                {sp.items.map(item)}
              </div>
            )
          )}
        </nav>

        <div className="ws-you">
          <Link className="ws-you-me" href="/me" aria-current={current("/me") ? "page" : undefined}>
            <Av name={name} className="av-sm" src={avatar} />
            <span>
              <b>{name}</b>
              <small>View profile</small>
            </span>
          </Link>
          {kind === "member" ? (
            <Link className="ws-you-ic" href="/settings" aria-label="Settings" title="Settings">
              <Ic name="gear" />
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