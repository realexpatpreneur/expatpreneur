import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { icsFile } from "@/lib/calendar";
import { url } from "@/lib/email";
import { placeText } from "@/lib/events";

// The calendar file for a public event, for anybody: the venue only, never
// the full address or the link, which follow by email.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: event } = await supabase
    .from("events")
    .select("title, description, starts_at, ends_at, venue, is_online, slug")
    .eq("slug", slug)
    .eq("visibility", "public")
    .eq("status", "published")
    .maybeSingle();

  if (!event) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(
    icsFile({
      ...event,
      location: placeText(event),
      url: url(`/e/${event.slug}`),
      uid: event.slug,
    }),
    {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
      },
    }
  );
}
