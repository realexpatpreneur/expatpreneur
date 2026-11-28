"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Skeleton } from "@/components/skeleton";

// Shown the moment a link is clicked, until the page itself arrives.
//
// A workspace page is drawn inside its own frame (the sidebar, the bar
// across the top, the grey canvas). While one of those was loading the
// website's frame showed instead, with its header and its gradient, so
// the app looked like the public site for a second. Now the loading
// screen draws the frame of whichever side the page belongs to.

// Pages that only exist inside the workspace.
const WORKSPACE = [
  "/home", "/for-you", "/messages", "/notifications", "/search",
  "/my-village", "/my-circle", "/village", "/circles", "/settings", "/me",
  "/admin", "/global", "/lead", "/educator", "/groups", "/pods",
  "/network", "/library", "/more", "/upgrade", "/saved",
];
// Pages that are public to visitors and part of the workspace for members.
const BOTH = [
  "/events", "/jobs", "/learning", "/businesses", "/directory", "/media",
  "/watch", "/markets", "/live",
];

const under = (path: string, list: string[]) =>
  list.some((p) => path === p || path.startsWith(`${p}/`));

// Whether somebody is signed in, from the session cookie the browser
// already holds. The server draw assumes not.
const signedIn = () => /(^|;\s*)sb-[^=]+-auth-token/.test(document.cookie);

export default function Loading() {
  const path = usePathname() ?? "/";
  const member = useSyncExternalStore(
    () => () => {},
    signedIn,
    () => false
  );

  if (under(path, WORKSPACE) || (member && under(path, BOTH))) {
    return (
      <div className="mapp v2 ws no-rail" aria-hidden="true">
        <aside className="mside ws-side skel-side">
          <div className="skel skel-line" style={{ width: "70%", height: 30 }} />
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="skel skel-line" style={{ width: `${55 + ((i * 13) % 35)}%` }} />
          ))}
        </aside>
        <div className="mmain">
          <header className="mtop">
            <span className="cmd" />
          </header>
          <div className="mbody">
            <Skeleton rows={3} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pub">
      <section className="pubsec">
        <Skeleton rows={3} />
      </section>
    </div>
  );
}
