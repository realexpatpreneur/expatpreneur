import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { whenText, priceText, attendOf, attendLabel, placeText, EVENT_COLUMNS, type EventRow } from "@/lib/events";
import { PublicPage } from "@/components/public-page";
import { GuestRegisterForm } from "@/app/events/forms";
import { CalendarMenu } from "@/components/calendar-menu";
import { YourTime } from "@/components/your-time";
import { VenueMap } from "@/components/venue-map";
import { url } from "@/lib/email";

// What a shared link says about the event, alongside its preview card
// (opengraph-image.tsx next to this page).
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("title, description, starts_at, ends_at, timezone")
    .eq("slug", slug)
    .eq("visibility", "public")
    .eq("status", "published")
    .maybeSingle();
  if (!data) return { title: "Event, ExpatPreneurs Global" };
  const about = (data.description ?? "").replace(/\s+/g, " ").trim().slice(0, 180);
  const description = `${whenText(data)}. ${about}`;
  return {
    title: `${data.title}, ExpatPreneurs Global`,
    description,
    openGraph: {
      title: data.title,
      description,
      type: "website",
      images: [{ url: url(`/e/${slug}/share.jpg`), width: 1200, height: 630, alt: data.title }],
    },
    twitter: { card: "summary_large_image", title: data.title, description, images: [url(`/e/${slug}/share.jpg`)] },
  };
}

// The public face of an event. Anyone can open this, whether they have an
// account or not, as long as the host made the event public.
export default async function PublicEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ registered?: string }>;
}) {
  const { slug } = await params;
  const { registered } = await searchParams;
  const supabase = await createClient();

  // Same as /events: a star on events is a permission error since 0074,
  // so every public event link has been answering not found.
  const { data } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("slug", slug)
    .eq("visibility", "public")
    .eq("status", "published")
    .maybeSingle();

  if (!data) notFound();
  const event = data as EventRow;

  const { data: placesTaken } = await supabase.rpc("event_places_taken", { p_event: event.id });
  const taken = typeof placesTaken === "number" ? placesTaken : 0;
  const left = Math.max(event.capacity - taken, 0);
  const fill = Math.min(100, Math.round((taken / Math.max(event.capacity, 1)) * 100));

  // The date as a calendar page, in the event's own time zone.
  const tz = event.timezone || "UTC";
  const startsAt = new Date(event.starts_at);
  const dayPart = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o }).format(startsAt);

  const { data: village } = event.village_id
    ? await supabase
        .from("villages")
        .select("name, city")
        .eq("id", event.village_id)
        .maybeSingle()
    : { data: null };

  const attend = attendOf(event);
  const { data: platformRow } = await supabase.from("events").select("online_platform").eq("id", event.id).maybeSingle();
  const platform = (platformRow as { online_platform?: string | null } | null)?.online_platform ?? null;
  const where =
    attend === "online"
      ? placeText(event, platform)
      : [placeText(event, platform), village?.city].filter(Boolean).join(", ");

  return (
    <PublicPage>
      <main className="d-page">
        {/* For somebody who has never heard of us, this is the whole of the
            company they see, so it opens on the evening itself. */}
        <section className="d-wrap" style={{ paddingTop: 28 }}>
          <div className="d-evhero">
            <div
              className="d-evhero-img"
              style={{ backgroundImage: `url('${(event.cover_url || "/brand/members.jpg").replace(/'/g, "%27")}')` }}
              aria-hidden="true"
            />
            <div className="d-evhero-in">
              <div className="d-evdate" aria-label={dayPart({ weekday: "long", day: "numeric", month: "long" })}>
                <span>{dayPart({ month: "short" })}</span>
                <b>{dayPart({ day: "numeric" })}</b>
                <small>{dayPart({ weekday: "short" })}</small>
              </div>
              <div className="d-evhero-t">
                <div className="d-evtags">
                  {village?.name ? <span>{village.name}</span> : null}
                  <span>Open to everyone</span>
                  <span>{attendLabel(event, platform)}</span>
                </div>
                <h1>{event.title}</h1>
                <p>
                  {whenText(event)} &middot; {where}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="d-wrap d-evbody">
          <div className="d-evmain">
            <div className="d-evfacts">
              <div>
                <small>When</small>
                <b>{dayPart({ weekday: "long", day: "numeric", month: "long" })}</b>
                <span>{whenText(event).replace(/^[^,]*,\s*/, "")}</span>
                <YourTime iso={event.starts_at} end={event.ends_at} zone={event.timezone} />
              </div>
              <div>
                <small>Where</small>
                <b>
                  {attend === "online"
                    ? placeText(event, platform)
                    : event.venue ?? "To be confirmed"}
                </b>
                <span>
                  {attend === "online"
                    ? "The link is sent once your place is confirmed."
                    : attend === "hybrid"
                      ? `${village?.city ? `${village.city}. ` : ""}Or join ${platform && platform !== "Online link" ? `on ${platform}` : "online"}: the link is sent once your place is confirmed.`
                      : village?.city ?? "The full address follows by email."}
                </span>
              </div>
              <div>
                <small>Price</small>
                <b>{priceText(event)}</b>
                <span>{event.requires_approval ? "The host confirms each place." : "Your place is confirmed straight away."}</span>
              </div>
            </div>

            {event.description ? (
              <div className="d-evabout">
                <h2>About this event</h2>
                <p>{event.description}</p>
              </div>
            ) : null}

            {attend !== "online" && event.venue ? (
              <VenueMap query={[event.venue, village?.city].filter(Boolean).join(", ")} />
            ) : null}

            <div className="d-evhow">
              <h2>How it works</h2>
              <ol>
                <li>
                  <b>Register</b>
                  <span>Your name and email are enough. Tell the host what you hope to get from the evening.</span>
                </li>
                <li>
                  <b>Hear from us</b>
                  <span>
                    {event.requires_approval
                      ? "The host reads each request and confirms your place by email."
                      : "Your confirmation arrives by email, with the details."}
                  </span>
                </li>
                <li>
                  <b>Come along</b>
                  <span>
                    {attend === "online"
                      ? "The link follows nearer the time."
                      : attend === "hybrid"
                        ? "The full address and the link follow nearer the time. Come in person or join online."
                        : "The full address follows nearer the time, so it is never left lying on a page."}
                  </span>
                </li>
              </ol>
            </div>
          </div>

          <aside className="d-evside">
            <div className="d-evreg">
              <div className="d-evreg-top">
                <b>{priceText(event)}</b>
                <span>{dayPart({ weekday: "short", day: "numeric", month: "short" })}</span>
              </div>
              <div className="d-evmeter" aria-label={`${taken} of ${event.capacity} places taken`}>
                <div>
                  <i style={{ width: `${fill}%` }} />
                </div>
                <span>
                  {left === 0 ? "Full, with a waiting list" : `${left} ${left === 1 ? "place" : "places"} left`}
                  <em>{event.capacity} in all</em>
                </span>
              </div>
              <div className="d-evreg-body">
                {registered ? (
                  <>
                    <h3>You are registered</h3>
                    <p>
                      {event.requires_approval
                        ? "The host reviews each registration and will be in touch."
                        : "The details are on their way to your inbox."}
                    </p>
                  </>
                ) : (
                  <>
                    <h3>Save your place</h3>
                    <div className="d-form">
                      <GuestRegisterForm
                        eventId={event.id}
                        slug={event.slug}
                        requiresApproval={event.requires_approval}
                        priced={Boolean(event.price_cents)}
                      />
                    </div>
                  </>
                )}
                <CalendarMenu
                  className="d-calmenu"
                  event={{
                    title: event.title,
                    description: event.description,
                    starts_at: event.starts_at,
                    ends_at: event.ends_at,
                    location: placeText(event, platform),
                    url: url(`/e/${event.slug}`),
                  }}
                  ics={`/e/${event.slug}/calendar`}
                />
              </div>
            </div>

            <div className="d-inkbox" style={{ padding: 28 }}>
              <h3 className="d-h2 d-light" style={{ fontSize: 22 }}>About ExpatPreneurs</h3>
              <p style={{ marginTop: 10, fontSize: 15, lineHeight: 1.6, color: "#B9C3CD" }}>
                A curated network of expat entrepreneurs. Most of what we do is
                for members, but some events are open to anyone.
              </p>
              <div style={{ marginTop: 20 }}>
                <Link className="d-btn d-btn-mint d-shine" href="/apply">
                  Request an invitation
                </Link>
              </div>
            </div>
          </aside>
        </section>
      </main>
    </PublicPage>
  );
}
