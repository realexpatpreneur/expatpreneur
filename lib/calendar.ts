// Adding an event to somebody's calendar: links that open the event
// already filled in, in Google Calendar, Outlook, Office 365 and Yahoo,
// and the .ics file that Apple Calendar and everything else opens.

export type CalendarEvent = {
  title: string;
  description?: string | null;
  starts_at: string;
  ends_at?: string | null;
  // Only what this reader may see: the venue, or the address or link once
  // they are allowed it.
  location?: string | null;
  // The event's own page, so the entry leads back to the details.
  url: string;
};

const endOf = (e: CalendarEvent) =>
  e.ends_at ?? new Date(new Date(e.starts_at).getTime() + 2 * 3600 * 1000).toISOString();

// 20261203T180000Z, the form calendars agree on.
export const stamp = (iso: string) =>
  new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

// 2026-12-03T18:00:00Z, the form Outlook asks for.
const isoSeconds = (iso: string) => new Date(iso).toISOString().split(".")[0] + "Z";

function notes(e: CalendarEvent) {
  const about = (e.description ?? "").replace(/\s+/g, " ").trim();
  const short = about.length > 400 ? `${about.slice(0, 397)}...` : about;
  return [short, `Details: ${e.url}`].filter(Boolean).join("\n\n");
}

export function calendarLinks(e: CalendarEvent) {
  const end = endOf(e);
  const where = e.location ?? "";
  const body = notes(e);

  const google = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(e.starts_at)}/${stamp(end)}`,
    details: body,
    location: where,
  });

  const outlookParams = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: e.title,
    startdt: isoSeconds(e.starts_at),
    enddt: isoSeconds(end),
    body,
    location: where,
  });

  const yahoo = new URLSearchParams({
    v: "60",
    title: e.title,
    st: stamp(e.starts_at),
    et: stamp(end),
    desc: body,
    in_loc: where,
  });

  // Spaces as %20 rather than "+": Outlook shows a "+" literally. A real
  // plus is already written %2B, so this changes nothing else.
  const q = (p: URLSearchParams) => p.toString().replace(/\+/g, "%20");

  return {
    google: `https://calendar.google.com/calendar/render?${q(google)}`,
    outlook: `https://outlook.live.com/calendar/0/action/compose?${q(outlookParams)}`,
    office: `https://outlook.office.com/calendar/0/action/compose?${q(outlookParams)}`,
    yahoo: `https://calendar.yahoo.com/?${q(yahoo)}`,
  };
}

const escapeIcs = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// The .ics file, for Apple Calendar and any other calendar app.
export function icsFile(e: CalendarEvent & { uid: string }) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ExpatPreneurs Global//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}@expatpreneurs`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(e.starts_at)}`,
    `DTEND:${stamp(endOf(e))}`,
    `SUMMARY:${escapeIcs(e.title)}`,
    `DESCRIPTION:${escapeIcs(notes(e))}`,
    `LOCATION:${escapeIcs(e.location ?? "")}`,
    `URL:${e.url}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcs(e.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

// A whole calendar of events, for feeds people subscribe to. Calendar apps
// fetch it again every few hours, so new and changed events appear by
// themselves; a called-off event is sent as cancelled so it disappears.
export function icsFeed(
  name: string,
  events: (CalendarEvent & { uid: string; cancelled?: boolean; updated_at?: string | null })[]
) {
  const out = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ExpatPreneurs Global//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(name)}`,
    "X-PUBLISHED-TTL:PT3H",
    "REFRESH-INTERVAL;VALUE=DURATION:PT3H",
  ];
  for (const e of events) {
    out.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}@expatpreneurs`,
      `DTSTAMP:${stamp(e.updated_at ?? new Date().toISOString())}`,
      `DTSTART:${stamp(e.starts_at)}`,
      `DTEND:${stamp(endOf(e))}`,
      `SUMMARY:${escapeIcs(e.title)}`,
      `DESCRIPTION:${escapeIcs(notes(e))}`,
      `LOCATION:${escapeIcs(e.location ?? "")}`,
      `URL:${e.url}`,
      `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`,
      "END:VEVENT"
    );
  }
  out.push("END:VCALENDAR");
  return out.join("\r\n");
}

// Links that subscribe a calendar app to a feed, so it stays up to date.
export function subscribeLinks(feedUrl: string, name: string) {
  const webcal = feedUrl.replace(/^https?:\/\//, "webcal://");
  return {
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    apple: webcal,
    outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}&name=${encodeURIComponent(name)}`,
    office: `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}&name=${encodeURIComponent(name)}`,
  };
}
