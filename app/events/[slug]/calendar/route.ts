import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { icsFile } from "@/lib/calendar";
import { url } from "@/lib/email";

// The calendar file a member downloads. It carries the address or the
// link only when event_details gives them to this member.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: event } = await supabase
    .from("events")
    .select("id, title, description, starts_at, ends_at, venue, is_online, slug")
    .eq("slug", slug)
    .maybeSingle();

  if (!event) return new NextResponse("Not found", { status: 404 });

  const { data: details } = await supabase
    .from("event_details")
    .select("online_url, address")
    .eq("id", event.id)
    .maybeSingle();

  const location = event.is_online
    ? details?.online_url ?? "Online"
    : [event.venue, details?.address].filter(Boolean).join(", ");

  return new NextResponse(
    icsFile({ ...event, location, url: url(`/events/${event.slug}`), uid: event.slug }),
    {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
        "Cache-Control": "private, no-store",
      },
    }
  );
}
