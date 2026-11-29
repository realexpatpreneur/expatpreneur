"use client";

import { useSyncExternalStore } from "react";

// The event's time in the reader's own clock, shown only when it differs
// from the event's time zone: somebody in Lagos looking at a Dubai event
// sees when that is for them. The server cannot know where the reader is,
// so this appears once the browser has said.
const subscribe = () => () => {};
const readerZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function YourTime({
  iso,
  end,
  zone,
  className = "",
}: {
  iso: string;
  end?: string | null;
  zone: string | null;
  className?: string;
}) {
  const mine = useSyncExternalStore(subscribe, readerZone, () => null);
  if (!mine) return null;

  const at = (d: string) =>
    new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: mine });
  const theirs = (d: string, z: string) =>
    new Date(d).toLocaleString("en-GB", { timeZone: z, day: "numeric", hour: "2-digit", minute: "2-digit" });

  // Nothing to say when the reader is already in the event's clock.
  if (zone && theirs(iso, zone) === theirs(iso, mine)) return null;

  const day = new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: mine });
  const place = mine.split("/").pop()?.replace(/_/g, " ") ?? mine;
  return (
    <span className={`yourtime ${className}`}>
      Your time: {day}, {at(iso)}
      {end ? ` to ${at(end)}` : ""} ({place})
    </span>
  );
}
