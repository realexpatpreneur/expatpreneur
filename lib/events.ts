import type { SupabaseClient } from "@supabase/supabase-js";
// Shared helpers for events: how a time reads, and who may register.

export type EventRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  venue: string | null;
  // Served by the event_details view, not by a read of the table. Absent
  // from EVENT_COLUMNS on purpose, so these are optional here.
  address?: string | null;
  release_hours: number;
  is_online: boolean;
  online_url?: string | null;
  waitlist: boolean;
  visibility: string;
  audience: string;
  audience_id: string | null;
  tier: string;
  requires_approval: boolean;
  show_guest_list: boolean;
  capacity: number;
  visitor_places: number;
  price_cents: number;
  member_price_cents: number | null;
  currency: string;
  status: string;
  village_id: string | null;
  host_id: string | null;
  // In EVENT_COLUMNS and so in every read, but it was never on this type,
  // which is why the event page promised reminders without being able to
  // ask whether the host had turned any on.
  reminders?: {
    week?: boolean;
    day?: boolean;
    hour?: boolean;
    changes?: boolean;
    thanks?: boolean;
  } | null;
};

// A timezone the formatter does not recognise throws, and one bad row
// should never take a page down. Anything unknown falls back to the
// reader's own zone.
function safeZone(zone: string | null | undefined) {
  if (!zone) return undefined;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone });
    return zone;
  } catch {
    return undefined;
  }
}

export function whenText(event: { starts_at: string; ends_at: string | null; timezone: string }) {
  const zone = safeZone(event.timezone);
  const start = new Date(event.starts_at);
  const date = start.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: zone,
  });
  const from = start.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone,
  });
  if (!event.ends_at) return `${date}, ${from}`;
  const to = new Date(event.ends_at).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone,
  });
  return `${date}, ${from} to ${to}`;
}

// What this person pays for a ticket. A Village Member pays the member
// price when the event carries one; null means the same as everybody
// else, which is how a course has worked since 0021.
export function ticketPrice(
  event: { price_cents: number; member_price_cents?: number | null },
  paid = false
) {
  if (paid && event.member_price_cents != null) return event.member_price_cents;
  return event.price_cents;
}

export function priceText(
  event: { price_cents: number; member_price_cents?: number | null; currency: string },
  paid = false
) {
  const cents = ticketPrice(event, paid);
  if (!cents) return "Free";
  return `${(cents / 100).toFixed(2)} ${event.currency}`;
}

// The saving a Village Member gets here, if there is one, in a line.
export function memberSaving(
  event: { price_cents: number; member_price_cents?: number | null; currency: string }
) {
  const m = event.member_price_cents;
  if (m == null || m >= event.price_cents) return null;
  if (!m) return "Free for Village Members";
  return `${(m / 100).toFixed(2)} ${event.currency} for Village Members`;
}

// Who the event is open to, in a line a member can read.
export function audienceText(
  event: { visibility: string; audience: string; tier: string },
  audienceName: string | null
) {
  if (event.visibility === "public") return "Anyone, on or off the platform";
  // audienceName is the name of the Village or Circle the event is for,
  // not the Village hosting it: the two can differ.
  const who =
    event.audience === "global"
      ? "Members in every Village"
      : event.audience === "circle"
        ? audienceName
          ? `Members of ${audienceName}`
          : "Members of one Circle"
        : audienceName
          ? `Members of the ${audienceName} Village`
          : "Members";
  return event.tier === "paid" ? `${who}, Village Members only` : who;
}

// The same rules the database enforces, so the page can explain itself
// instead of failing on submit.
// Membership given rather than paid for counts everywhere it is given,
// so this asks the same question lib/member.ts asks.
const onMembership = (member: { plan: string; complimentary?: boolean }) =>
  member.plan === "paid" || Boolean(member.complimentary);

export function registrationBlock(
  event: EventRow,
  member: {
    plan: string;
    complimentary?: boolean;
    village_id: string | null;
    circle_id: string | null;
  } | null
): string | null {
  if (event.visibility === "public") return null;
  if (!member) return "This event is for members.";
  if (event.tier === "paid" && !onMembership(member)) {
    return "This event is open to Village Members.";
  }
  if (event.audience === "village" && event.audience_id !== member.village_id) {
    return onMembership(member)
      ? null
      : "Attending events in other Villages is part of Village Membership.";
  }
  if (event.audience === "circle" && event.audience_id !== member.circle_id) {
    return "This event is for one Circle.";
  }
  return null;
}

export function slugify(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "event"}-${suffix}`;
}
// A date and a clock time as somebody types them, in the time zone they
// chose, turned into the moment it is. Without this the server read
// "19:00" as 19:00 in London, so a Dubai dinner set for 19:00 showed as
// 23:00 everywhere it was displayed in Dubai time.
export function zonedToUtc(date: string, time: string, timezone: string): string {
  const zone = safeZone(timezone);
  const guess = new Date(`${date}T${time}:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(guess)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, Number(p.value)])
  ) as Record<string, number>;
  const asIfUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const offset = asIfUtc - guess.getTime();
  return new Date(guess.getTime() - offset).toISOString();
}

// The other way: a stored moment as the date and clock time it is in a
// time zone, for filling in an edit form.
export function utcToZoned(iso: string, timezone: string): { date: string; time: string } {
  const zone = safeZone(timezone);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(new Date(iso))
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, p.value])
  ) as Record<string, string>;
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

// Every column of an event except the two that are earned. online_url and
// address are served by the event_details view instead, to whoever runs
// the event and to whoever is registered once release_hours has come
// round, which is what the page has always promised and what 0074 made
// true. A select that names either column here is a permission error.
export const EVENT_COLUMNS =
  "id, slug, village_id, host_id, title, description, cover_url, starts_at, ends_at, timezone, venue, is_online, visibility, audience, audience_id, tier, requires_approval, show_guest_list, capacity, visitor_places, waitlist, price_cents, member_price_cents, currency, refund_policy, reminders, status, release_hours, created_at, updated_at";

// The name of the Village or Circle an event is for, for audienceText.
export async function audienceNameOf(
  supabase: SupabaseClient,
  event: { audience: string; audience_id: string | null }
): Promise<string | null> {
  if (!event.audience_id) return null;
  const table = event.audience === "circle" ? "circles" : event.audience === "village" ? "villages" : null;
  if (!table) return null;
  const { data } = await supabase.from(table).select("name").eq("id", event.audience_id).maybeSingle();
  return (data?.name as string | undefined) ?? null;
}

// How people attend. Online means there is a joining link; an online event
// that also has a real venue is both, in the room and on the link. Older
// online events carry the venue "Online", so they stay online only.
export type Attend = "in_person" | "online" | "hybrid";

export function attendOf(e: { is_online: boolean; venue: string | null }): Attend {
  if (!e.is_online) return "in_person";
  return e.venue && e.venue.trim().toLowerCase() !== "online" ? "hybrid" : "online";
}

export function attendLabel(e: { is_online: boolean; venue: string | null }, platform?: string | null) {
  const a = attendOf(e);
  const on = platform && platform !== "Online link" ? ` on ${platform}` : "";
  return a === "in_person" ? "In person" : a === "online" ? `Online${on}` : `In person and online${on}`;
}

// The place in a line: the venue, "Online, on Zoom", or both.
export function placeText(e: { is_online: boolean; venue: string | null }, platform?: string | null) {
  const a = attendOf(e);
  const on = platform && platform !== "Online link" ? ` on ${platform}` : "";
  if (a === "in_person") return e.venue ?? "To be confirmed";
  if (a === "online") return `Online${on}`;
  return `${e.venue}, and online${on}`;
}
