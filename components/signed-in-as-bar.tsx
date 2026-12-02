"use client";

import { useSyncExternalStore } from "react";
import { AS_COOKIE, readSignedInAs } from "@/lib/sign-in-as-shared";

// The bar a Global Admin sees the whole time they are signed in as a
// member. Read in the browser, so the pages around it stay as fast as
// they are for everybody else.
const noChange = () => () => {};
const current = () => {
  const hit = document.cookie.split("; ").find((c) => c.startsWith(AS_COOKIE + "="));
  return hit ? decodeURIComponent(hit.slice(AS_COOKIE.length + 1)) : "";
};

export function SignedInAsBar() {
  const raw = useSyncExternalStore(noChange, current, () => "");
  const as = readSignedInAs(raw);
  if (!as) return null;
  const until = new Date(as.until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="sia-bar" role="status">
      <span className="sia-dot" aria-hidden="true" />
      <span className="sia-t">
        Signed in as <b>{as.memberName}</b>
        <small>Everything you do is done as them. Until {until}.</small>
      </span>
      <form action="/as/end" method="post">
        <button type="submit">Back to my account</button>
      </form>
    </div>
  );
}
