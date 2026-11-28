import Link from "next/link";
import { Ic } from "@/components/icon";

// One event as a card in the admin and Global team lists: its photo
// with the date on it, what it is, where and when, and how full it is.

const FALLBACK = ["/brand/members.jpg", "/brand/cafe.jpg", "/brand/invite.jpg"];

function fallbackFor(id: string) {
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return FALLBACK[n % FALLBACK.length];
}

export function EventCard({
  id,
  href,
  title,
  cover,
  startsAt,
  timezone,
  place,
  time,
  status,
  taken,
  capacity,
  price,
  past,
}: {
  id: string;
  href: string;
  title: string;
  cover?: string | null;
  startsAt: string;
  timezone?: string | null;
  place: string;
  time: string;
  status?: { text: string; tone: "on" | "off" | "warn" } | null;
  taken?: number | null;
  capacity?: number | null;
  price?: string | null;
  past?: boolean;
}) {
  let zone = "UTC";
  try {
    if (timezone) {
      new Intl.DateTimeFormat("en-GB", { timeZone: timezone });
      zone = timezone;
    }
  } catch {
    zone = "UTC";
  }
  const start = new Date(startsAt);
  const day = start.toLocaleDateString("en-GB", { day: "numeric", timeZone: zone });
  const month = start.toLocaleDateString("en-GB", { month: "short", timeZone: zone });
  const weekday = start.toLocaleDateString("en-GB", { weekday: "short", timeZone: zone });
  const year = start.toLocaleDateString("en-GB", { year: "numeric", timeZone: zone });
  const thisYear = new Date().toLocaleDateString("en-GB", { year: "numeric", timeZone: zone });
  const pct =
    capacity && taken != null ? Math.min(100, Math.round((taken / capacity) * 100)) : null;

  return (
    <Link className={`evc ${past ? "past" : ""}`} href={href} prefetch={false}>
      <div
        className="evc-photo"
        style={{ backgroundImage: `url('${(cover || fallbackFor(id)).replace(/'/g, "%27")}')` }}
      >
        <span className="evc-date">
          <b>{day}</b>
          <span>{month}</span>
        </span>
        {status ? <span className={`evc-state ${status.tone}`}>{status.text}</span> : null}
      </div>
      <div className="evc-body">
        <h3>{title}</h3>
        <p>
          <Ic name="pin" />
          {place}
        </p>
        <p>
          <Ic name="clock" />
          {weekday}
          {year !== thisYear ? ` ${year}` : ""}, {time}
        </p>
      </div>
      <div className="evc-foot">
        {pct != null ? (
          <>
            <span className="evc-count">
              <b>{taken}</b> of {capacity} {past ? "came" : "going"}
            </span>
            <span className="evc-bar" aria-hidden="true">
              <i style={{ width: `${Math.max(pct, taken ? 4 : 0)}%` }} />
            </span>
          </>
        ) : (
          <span className="evc-count">{taken ?? 0} {past ? "came" : "going"}</span>
        )}
        {price ? <span className="evc-price">{price}</span> : null}
      </div>
    </Link>
  );
}

// The time of day only, from the long whenText line.
export function timeOnly(when: string) {
  const i = when.indexOf(", ");
  return i >= 0 ? when.slice(i + 2) : when;
}
