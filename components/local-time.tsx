"use client";

import { useSyncExternalStore } from "react";

// A date and time in the reader's own clock. The server does not know
// where the reader is, so it prints UTC first and the browser corrects it.
const subscribe = () => () => {};

export function LocalTime({ iso, end }: { iso: string; end?: string | null }) {
  const local = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  const opts: Intl.DateTimeFormatOptions = local ? {} : { timeZone: "UTC" };
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", ...opts });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", ...opts });
  const until = end ? new Date(end).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", ...opts }) : null;
  return (
    <>
      {day}, {time}
      {until ? ` to ${until}` : ""}
      {local ? "" : " UTC"}
    </>
  );
}
