import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { icsFeed } from "@/lib/calendar";
import { url } from "@/lib/email";
import { attendOf, placeText } from "@/lib/events";

// A Village's public events as a calendar anyone can subscribe to.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: village } = await supabase.from("villages").select("id, name, city").eq("slug", slug).maybeSingle();
  if (!village) return new NextResponse("Not found", { status: 404 });

  const { data: events } = await supabase
    .from("events")
    .select("slug, title, description, starts_at, ends_at, venue, is_online, status, updated_at")
    .eq("village_id", village.id)
    .eq("visibility", "public")
    .in("status", ["published", "cancelled"])
    .gte("starts_at", new Date(Date.now() - 30 * 86400000).toISOString())
    .order("starts_at")
    .limit(200);

  const body = icsFeed(
    `ExpatPreneurs ${village.name}`,
    (events ?? []).map((e) => ({
      uid: e.slug,
      title: e.title,
      description: e.description,
      starts_at: e.starts_at,
      ends_at: e.ends_at,
      location: attendOf(e) === "online" ? placeText(e) : [placeText(e), village.city].filter(Boolean).join(", "),
      url: url(`/e/${e.slug}`),
      cancelled: e.status === "cancelled",
      updated_at: e.updated_at,
    }))
  );

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${slug}.ics"`,
      "Cache-Control": "public, max-age=900",
    },
  });
}
