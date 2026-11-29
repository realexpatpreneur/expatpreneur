import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { icsFeed } from "@/lib/calendar";
import { url } from "@/lib/email";
import { placeText } from "@/lib/events";

// A member's own calendar feed, which Google Calendar, Apple Calendar and
// Outlook fetch on their own. Calendar apps cannot sign in, so the address
// carries a private token instead (0101). It holds the events the member
// has a place at or asked for, and what is on in their Village and across
// every Village. Never the address or the link: those stay on the page.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const clean = token.replace(/\.ics$/, "");
  if (!/^[0-9a-f-]{36}$/i.test(clean)) return new NextResponse("Not found", { status: 404 });

  const admin = createAdminClient();
  const { data: feed } = await admin.from("calendar_feeds").select("profile_id").eq("token", clean).maybeSingle();
  if (!feed) return new NextResponse("Not found", { status: 404 });

  const { data: me } = await admin.from("profiles").select("village_id").eq("id", feed.profile_id).maybeSingle();
  const since = new Date(Date.now() - 30 * 86400000).toISOString();

  const [{ data: mine }, { data: open }] = await Promise.all([
    admin
      .from("event_registrations")
      .select("status, events(id, slug, title, description, starts_at, ends_at, venue, is_online, status, updated_at)")
      .eq("profile_id", feed.profile_id)
      .in("status", ["confirmed", "pending"]),
    admin
      .from("events")
      .select("id, slug, title, description, starts_at, ends_at, venue, is_online, status, updated_at, audience, audience_id")
      .eq("status", "published")
      .gte("starts_at", since)
      .or(`audience.eq.global,and(audience.eq.village,audience_id.eq.${me?.village_id ?? "00000000-0000-0000-0000-000000000000"})`)
      .order("starts_at")
      .limit(200),
  ]);

  type Row = {
    id: string; slug: string; title: string; description: string | null; starts_at: string;
    ends_at: string | null; venue: string | null; is_online: boolean; status: string; updated_at: string | null;
  };
  const seen = new Map<string, Row & { going?: string }>();
  for (const r of mine ?? []) {
    const e = (Array.isArray(r.events) ? r.events[0] : r.events) as Row | null;
    if (e && e.starts_at >= since) seen.set(e.id, { ...e, going: r.status });
  }
  for (const e of (open ?? []) as Row[]) if (!seen.has(e.id)) seen.set(e.id, e);

  const body = icsFeed(
    "ExpatPreneurs",
    [...seen.values()].map((e) => ({
      uid: e.slug,
      title: e.going === "pending" ? `${e.title} (waiting for the host)` : e.title,
      description: e.description,
      starts_at: e.starts_at,
      ends_at: e.ends_at,
      location: placeText(e),
      url: url(`/events/${e.slug}`),
      cancelled: e.status === "cancelled",
      updated_at: e.updated_at,
    }))
  );

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="expatpreneurs.ics"',
      "Cache-Control": "private, max-age=900",
      "X-Robots-Tag": "noindex",
    },
  });
}
