import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import { siteUrl } from "@/lib/site";
import { whenText } from "@/lib/events";

// The card WhatsApp, LinkedIn, Slack and the rest show when the link to a
// public event is shared: the cover, the date, the title and the place.
export const alt = "An ExpatPreneurs event";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data: event } = await supabase
    .from("events")
    .select("title, starts_at, ends_at, timezone, venue, is_online, cover_url, village_id")
    .eq("slug", slug)
    .eq("visibility", "public")
    .eq("status", "published")
    .maybeSingle();

  const { data: village } = event?.village_id
    ? await supabase.from("villages").select("city").eq("id", event.village_id).maybeSingle()
    : { data: null };

  const title = event?.title ?? "ExpatPreneurs Global";
  const cover = event?.cover_url || "/brand/members.jpg";
  const coverUrl = cover.startsWith("http") ? cover : `${siteUrl}${cover}`;
  const tz = event?.timezone || "UTC";
  const at = event ? new Date(event.starts_at) : new Date();
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o }).format(at);
  const where = event?.is_online ? "Online" : [event?.venue, village?.city].filter(Boolean).join(", ");

  return new ImageResponse(
    (
      <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", background: "#1F2D3A" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={coverUrl} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0, width: 1200, height: 630, objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: "linear-gradient(180deg, rgba(10,16,24,0.1) 0%, rgba(10,16,24,0.45) 45%, rgba(10,16,24,0.92) 100%)",
          }}
        />
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 56, display: "flex", alignItems: "flex-end", gap: 32 }}>
          {event ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: 132,
                padding: "16px 0 18px",
                borderRadius: 24,
                background: "#FFFFFF",
              }}
            >
              <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3, color: "#C2462E" }}>{part({ month: "short" }).toUpperCase()}</div>
              <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.05, color: "#0F1419" }}>{part({ day: "numeric" })}</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: "#6B7683" }}>{part({ weekday: "short" })}</div>
            </div>
          ) : null}
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: "#A8DCD1", letterSpacing: 1 }}>
              ExpatPreneurs Global · Open to everyone
            </div>
            <div style={{ display: "flex", marginTop: 12, fontSize: title.length > 40 ? 56 : 68, fontWeight: 800, lineHeight: 1.05, color: "#FFFFFF" }}>
              {title}
            </div>
            {event ? (
              <div style={{ display: "flex", marginTop: 16, fontSize: 28, color: "rgba(255,255,255,0.88)" }}>
                {whenText(event)}
                {where ? ` · ${where}` : ""}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
