import { WorkspaceShell } from "@/components/workspace-shell";
import { requestTime } from "@/lib/now";
import Link from "next/link";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";
import { CalendarMenu } from "@/components/calendar-menu";
import { YourTime } from "@/components/your-time";
import { VenueMap } from "@/components/venue-map";
import { CopyLink } from "@/app/learning/forms";
import { url } from "@/lib/email";
import { platformOf, joinLabel } from "@/lib/meeting";
import { Crumbs } from "@/components/crumbs";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import {
  attendOf,
  attendLabel,
  placeText,
  audienceNameOf,
  whenText,
  priceText,
  ticketPrice,
  memberSaving,
  audienceText,
  registrationBlock,
  type EventRow,
  EVENT_COLUMNS,
} from "@/lib/events";
import { RegisterForm, CancelForm, FeedbackForm } from "../forms";
import { createAdminClient } from "@/lib/supabase/admin";
import { PhotoForm, RemovePhoto } from "@/app/photos/forms";
import { TicketButton } from "@/app/upgrade/forms";
import { stripeReady } from "@/lib/stripe";

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const member = await requireMember("/events");
  // A Village Member pays the member price where the event carries one.
  const paying = isPaid(member);
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();

  if (!data) notFound();
  const event = data as EventRow;

  // The Zoom link and the full address are not columns a reader can take
  // off the table any more. event_details serves them to the two people
  // the page has always promised them to: whoever runs the event, and
  // whoever is registered once release_hours has come round. An empty
  // result here means this reader is neither, which is the same thing the
  // copy below says.
  const { data: details } = await supabase
    .from("event_details")
    .select("online_url, address")
    .eq("id", event.id)
    .maybeSingle();

  const [{ data: host }, { data: village }, { data: mine }, { data: guests }] =
    await Promise.all([
      event.host_id
        ? supabase
            .from("profiles")
            .select("id, full_name, headline, avatar_url")
            .eq("id", event.host_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      event.village_id
        ? supabase
            .from("villages")
            .select("name, city")
            .eq("id", event.village_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("event_registrations")
        .select("id, status")
        .eq("event_id", event.id)
        .eq("profile_id", member.id)
        .maybeSingle(),
      supabase
        .from("event_registrations")
        .select("profile_id, status")
        .eq("event_id", event.id)
        .eq("status", "confirmed")
        .limit(60),
    ]);

  const audienceName = await audienceNameOf(supabase, event);
  const guestIds = (guests ?? [])
    .map((g) => g.profile_id)
    .filter(Boolean) as string[];
  const { data: guestProfiles } = event.show_guest_list && guestIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, headline, avatar_url")
        .in("id", guestIds)
        .limit(30)
    : { data: [] };

  const { data: photos } = await supabase
    .from("event_photos")
    .select("id, url, caption, uploader_id")
    .eq("event_id", event.id)
    .order("created_at", { ascending: false })
    .limit(24);

  // Every confirmed place, not just the ones this reader can see: with a
  // private guest list a member sees only their own row, and the event
  // never looked full. Falls back to the visible count until 0100 is run.
  const { data: placesTaken } = await supabase.rpc("event_places_taken", { p_event: event.id });

  // The other dates of a repeating event (0101). Asked separately so the
  // page still loads before series_id exists.
  const { data: seriesRow } = await supabase.from("events").select("series_id").eq("id", event.id).maybeSingle();
  const { data: siblings } = seriesRow?.series_id
    ? await supabase
        .from("events")
        .select("slug, starts_at, timezone")
        .eq("series_id", seriesRow.series_id)
        .eq("status", "published")
        .neq("id", event.id)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at")
        .limit(12)
    : { data: [] as { slug: string; starts_at: string; timezone: string | null }[] };

  // After the event, somebody who was there is asked how it went, once
  // (0103). Read with the site's own reader: guests cannot read feedback.
  const endedAt = new Date(event.ends_at ?? event.starts_at).getTime();
  const askFeedback = mine?.status === "confirmed" && endedAt < requestTime();
  let gaveFeedback = false;
  if (askFeedback && mine) {
    const { data: fb } = await createAdminClient().from("event_feedback").select("id").eq("registration_id", mine.id).maybeSingle();
    gaveFeedback = Boolean(fb);
  }

  const isOver = new Date(event.starts_at).getTime() < requestTime();

  // The address and the link are not left sitting on a page for weeks.
  const hoursAway =
    (new Date(event.starts_at).getTime() - requestTime()) / 3600000;
  const detailsOut = hoursAway <= (event.release_hours ?? 48);
  const blocked = registrationBlock(event, member);
  // Going means a confirmed place: that is who gets the link, the address
  // and the reminders. On the list also covers a request waiting for the
  // host and the waiting list, which used to show the register button
  // again with no sign of where the person stood and no way to leave.
  const going = mine?.status === "confirmed";
  const onList =
    mine !== null && ["confirmed", "pending", "waitlist"].includes(mine.status);
  const declined = mine?.status === "declined";
  const visiting =
    event.village_id !== null && event.village_id !== member.village_id;
  const taken = typeof placesTaken === "number" ? placesTaken : (guests ?? []).length;

  // The date as a calendar page, in the event's own time zone.
  const tz = event.timezone || "UTC";
  const startsAt = new Date(event.starts_at);
  const dayPart = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o }).format(startsAt);
  const left = Math.max(event.capacity - taken, 0);
  const fill = Math.min(100, Math.round((taken / Math.max(event.capacity, 1)) * 100));
  const people = guestProfiles ?? [];

  // In person, online, or both, and which service the link is on (0102,
  // asked separately so the page loads before that column exists).
  const attend = attendOf(event);
  const { data: platformRow } = await supabase.from("events").select("online_platform").eq("id", event.id).maybeSingle();
  const platform: string | null =
    (platformRow as { online_platform?: string | null } | null)?.online_platform ?? platformOf(details?.online_url);
  const linkNote = details?.online_url
    ? null
    : going
      ? `The link appears here ${event.release_hours ?? 48} hours before, and comes by email.`
      : "The link goes to people whose place is confirmed.";
  const addressNote = details?.address
    ? details.address
    : going && !detailsOut
      ? `The full address appears here ${event.release_hours ?? 48} hours before.`
      : going
        ? null
        : "The full address goes to people whose place is confirmed.";
  const onlineName = platform && platform !== "Online link" ? platform : "online";

  return (
    <WorkspaceShell kind="member" nav="/events">
      <Crumbs trail={[["Events", "/events"], [event.title]]} />

      <section className="evx-hero">
        <div
          className="evx-hero-img"
          style={{ backgroundImage: `url('${(event.cover_url || "/brand/members.jpg").replace(/'/g, "%27")}')` }}
          aria-hidden="true"
        />
        <div className="evx-hero-in">
          <div className="evx-date" aria-label={dayPart({ weekday: "long", day: "numeric", month: "long" })}>
            <span className="evx-date-m">{dayPart({ month: "short" })}</span>
            <span className="evx-date-d">{dayPart({ day: "numeric" })}</span>
            <span className="evx-date-w">{dayPart({ weekday: "short" })}</span>
          </div>
          <div className="evx-hero-t">
            <div className="evx-tags">
              <span>{village?.name ? `${village.name} Village` : "Every Village"}</span>
              <span>{event.visibility === "public" ? "Open to everyone" : "Members"}</span>
              <span>{attendLabel(event, platform)}</span>
              {isOver ? <span>Already happened</span> : null}
            </div>
            <h1>{event.title}</h1>
            <p>
              {whenText(event)}
              {` \u00b7 ${placeText(event, platform)}`}
            </p>
          </div>
        </div>
      </section>

      <div className="evx-layout">
        <div className="evx-main">
          <div className="evx-facts">
            <div className="evx-fact">
              <span className="evx-fact-ic"><Ic name="clock" /></span>
              <div>
                <small>When</small>
                <b>{dayPart({ weekday: "long", day: "numeric", month: "long" })}</b>
                <span>{whenText(event).replace(/^[^,]*,\s*/, "")}</span>
                <YourTime iso={event.starts_at} end={event.ends_at} zone={event.timezone} />
              </div>
            </div>
            <div className="evx-fact">
              <span className="evx-fact-ic"><Ic name={attend === "online" ? "video" : "pin"} /></span>
              <div>
                <small>Where</small>
                {attend === "online" ? (
                  <>
                    <b>{platform && platform !== "Online link" ? `Online, on ${platform}` : "Online"}</b>
                    {linkNote ? <span>{linkNote}</span> : null}
                  </>
                ) : (
                  <>
                    <b>{event.venue ?? "To be confirmed"}</b>
                    {addressNote ? <span>{addressNote}</span> : null}
                    {attend === "hybrid" ? (
                      <span className="evx-also">
                        <Ic name="video" /> Also {onlineName === "online" ? "online" : `on ${onlineName}`}
                        {details?.online_url ? "" : ". The link goes to confirmed guests."}
                      </span>
                    ) : null}
                  </>
                )}
                {details?.online_url ? (
                  <a className="evx-join" href={details.online_url} target="_blank" rel="noreferrer">
                    <Ic name="video" />
                    {joinLabel(platform)}
                  </a>
                ) : null}
              </div>
            </div>
            <div className="evx-fact">
              {host ? (
                <Av name={host.full_name} src={host.avatar_url} className="evx-fact-av" />
              ) : (
                <span className="evx-fact-ic"><Ic name="user" /></span>
              )}
              <div>
                <small>Host</small>
                <b>
                  {host ? <Link href={`/members/${host.id}`}>{host.full_name}</Link> : "The Local Admins"}
                </b>
                {host?.headline ? <span>{host.headline}</span> : null}
              </div>
            </div>
          </div>

          {event.description ? (
            <section className="evx-about">
              <h2>About this event</h2>
              <p>{event.description}</p>
            </section>
          ) : null}

          {(siblings ?? []).length ? (
            <section className="evx-panel">
              <h2>Also on</h2>
              <p className="evx-quiet">This event repeats. Each date has its own places.</p>
              <div className="evx-dates">
                {(siblings ?? []).map((d) => (
                  <Link key={d.slug} href={`/events/${d.slug}`}>
                    {new Intl.DateTimeFormat("en-GB", { timeZone: d.timezone || "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(d.starts_at))}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {attend !== "online" && event.venue ? (
            <VenueMap
              // The full address when this reader may see it, which is the
              // most exact; otherwise the venue and the Village's city.
              query={details?.address ? details.address : [event.venue, village?.city].filter(Boolean).join(", ")}
            />
          ) : null}

          <section className="evx-panel">
            <h2>Good to know</h2>
            <dl className="evx-kv">
              <div>
                <dt><Ic name="users" /> Who can come</dt>
                <dd>
                  {audienceText(event, audienceName)}
                  {event.requires_approval ? ". The host approves each place." : ""}
                </dd>
              </div>
              <div>
                <dt><Ic name="tag" /> Price</dt>
                <dd>
                  {priceText(event, paying)}
                  {!paying && memberSaving(event) ? `. ${memberSaving(event)}` : ""}
                </dd>
              </div>
              <div>
                <dt><Ic name="grid" /> Places</dt>
                <dd>
                  {taken} of {event.capacity} taken
                  {event.visitor_places ? `, ${event.visitor_places} kept for visiting members` : ""}
                </dd>
              </div>
            </dl>
          </section>

          <section className="evx-panel">
            <div className="evx-head">
              <h2>Who is going</h2>
              <span>{taken} {taken === 1 ? "person" : "people"}</span>
            </div>
            {!event.show_guest_list ? (
              <p className="evx-quiet">The host keeps the guest list private for this event.</p>
            ) : people.length === 0 ? (
              <p className="evx-quiet">Nobody yet. Be the first.</p>
            ) : (
              <div className="evx-people">
                {people.map((person) => (
                  <Link key={person.id} href={`/members/${person.id}`} className="evx-person">
                    <Av name={person.full_name} src={person.avatar_url} />
                    <span>
                      <b>{person.full_name}</b>
                      {person.headline ? <small>{person.headline}</small> : null}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

              {isOver || (photos ?? []).length ? (
                <section className="evx-panel">
                  <h2>Photographs</h2>
                  {(photos ?? []).length === 0 ? (
                    <p className="muted small" style={{ marginTop: 8 }}>
                      None yet. If you were there, put one up.
                    </p>
                  ) : (
                    <div className="g3" style={{ marginTop: 12 }}>
                      {(photos ?? []).map((photo) => (
                        <div key={photo.id}>
                          <div className="shot">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={photo.url} alt={photo.caption ?? ""} />
                          </div>
                          {photo.caption ? (
                            <p className="muted small">{photo.caption}</p>
                          ) : null}
                          {photo.uploader_id === member.id ? (
                            <RemovePhoto photoId={photo.id} slug={event.slug} />
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                  {going ? (
                    <div style={{ marginTop: 16 }}>
                      <PhotoForm eventId={event.id} slug={event.slug} />
                    </div>
                  ) : null}
                </section>
              ) : null}

        </div>

        <aside className="evx-side">
          <div className="evx-reg">
            <div className="evx-reg-top">
              <b>{priceText(event, paying)}</b>
              <span>{dayPart({ weekday: "short", day: "numeric", month: "short" })}</span>
            </div>
            {!isOver ? (
              <div className="evx-meter" aria-label={`${taken} of ${event.capacity} places taken`}>
                <div className="evx-meter-bar">
                  <i style={{ width: `${fill}%` }} />
                </div>
                <span>
                  {left === 0 ? "Full" : `${left} ${left === 1 ? "place" : "places"} left`}
                  <em>
                    {taken} of {event.capacity} going
                  </em>
                </span>
              </div>
            ) : null}
            <div className="evx-reg-body">
                {onList ? (
                  <>
                    <p>
                      <span className="chip chip-mint">
                        {mine?.status === "waitlist"
                          ? "On the waiting list"
                          : mine?.status === "pending"
                            ? "Waiting for the host"
                            : "You are registered"}
                      </span>
                    </p>
                    {/* The job selects confirmed registrations only, so a
                        pending one never gets a reminder, and it reads the
                        event's own reminder flags. This said both come, to
                        everybody, whatever the event was set to. */}
                    {mine?.status === "confirmed" &&
                    (event.reminders?.day || event.reminders?.hour) ? (
                      <p className="muted small">
                        {event.reminders?.day && event.reminders?.hour
                          ? "A reminder comes the day before and an hour before it starts."
                          : event.reminders?.day
                            ? "A reminder comes the day before."
                            : "A reminder comes an hour before it starts."}
                      </p>
                    ) : null}
                    {mine?.status === "waitlist" ? (
                      <p className="muted small">
                        If a place comes free it goes to whoever has waited
                        longest, and you hear straight away.
                      </p>
                    ) : mine?.status === "pending" ? (
                      <p className="muted small">
                        {ticketPrice(event, paying)
                          ? "Your place is held. It is confirmed once your ticket is paid or the host confirms it."
                          : "The host has your request. Their answer comes to your notifications."}
                      </p>
                    ) : null}
                    {mine?.status !== "waitlist" ? (
                      <CalendarMenu
                        event={{
                          title: event.title,
                          description: event.description,
                          starts_at: event.starts_at,
                          ends_at: event.ends_at,
                          location:
                            attend === "online"
                              ? details?.online_url ?? "Online"
                              : [event.venue, details?.address, attend === "hybrid" ? details?.online_url ?? "and online" : null]
                                  .filter(Boolean)
                                  .join(", "),
                          url: url(`/events/${event.slug}`),
                        }}
                        ics={`/events/${event.slug}/calendar`}
                      />
                    ) : null}
                    <CancelForm
                      eventId={event.id}
                      slug={event.slug}
                      label={
                        mine?.status === "waitlist"
                          ? "Leave the waiting list"
                          : mine?.status === "pending"
                            ? "Withdraw my request"
                            : "Cancel my place"
                      }
                    />
                  </>
                ) : declined ? (
                  <>
                    <h3>The host could not offer you a place</h3>
                    <p className="muted small" style={{ marginTop: 8 }}>
                      This one is settled. Other events are on the events page.
                    </p>
                    <Link className="btn btn-ghost" href="/events">
                      See what else is on
                    </Link>
                  </>
                ) : blocked ? (
                  <>
                    <h3>{blocked}</h3>
                    <p className="muted small" style={{ marginTop: 8 }}>
                      You can still see what is on. Village Membership opens every
                      Village, including their events.
                    </p>
                    <Link className="btn btn-ghost" href="/upgrade">
                      See Village Membership
                    </Link>
                  </>
                ) : taken >= event.capacity ? (
                  event.waitlist ? (
                    <>
                      <h3>Full, but there is a list</h3>
                      <p className="muted small" style={{ marginTop: 8 }}>
                        People do drop out. Whoever has waited longest takes
                        the place, and hears straight away.
                      </p>
                      <RegisterForm
                        eventId={event.id}
                        slug={event.slug}
                        requiresApproval={event.requires_approval}
                        isVisitor={visiting}
                        label="Join the waiting list"
                        waitingList
                      />
                    </>
                  ) : (
                    <>
                      <h3>This one is full</h3>
                      <p className="muted small" style={{ marginTop: 8 }}>
                        No waiting list for this one. Ask the host.
                      </p>
                    </>
                  )
                ) : ticketPrice(event, paying) && stripeReady ? (
                  <>
                    <h3>{priceText(event, paying)}</h3>
                    <p className="muted small" style={{ marginTop: 8 }}>
                      A ticket confirms your place. Paying is what registers
                      you.
                    </p>
                    <TicketButton
                      eventId={event.id}
                      slug={event.slug}
                      label="Get a ticket"
                    />
                  </>
                ) : ticketPrice(event, paying) ? (
                  <>
                    <h3>{priceText(event, paying)}</h3>
                    <p className="muted small" style={{ marginTop: 8 }}>
                      Tickets are not being taken online yet. Register here,
                      and the host confirms your place once you have paid them.
                    </p>
                    <RegisterForm
                      eventId={event.id}
                      slug={event.slug}
                      requiresApproval={event.requires_approval}
                      isVisitor={visiting}
                      label={visiting ? "Register as a visitor" : "Register"}
                    />
                  </>
                ) : (
                  <RegisterForm
                    eventId={event.id}
                    slug={event.slug}
                    requiresApproval={event.requires_approval}
                    isVisitor={visiting}
                    label={visiting ? "Register as a visitor" : "Register"}
                  />
                )}
            </div>
          </div>

          {askFeedback ? (
            <div className="evx-reg evx-fb" id="feedback">
              <div className="evx-reg-body" style={{ marginTop: 0, borderTop: 0 }}>
                {gaveFeedback ? (
                  <p className="muted">Thank you for your feedback. The host reads every answer.</p>
                ) : (
                  <FeedbackForm registrationId={mine!.id} />
                )}
              </div>
            </div>
          ) : null}

          {event.visibility === "public" ? (
            <div className="evx-share">
              <b>Bring someone</b>
              <p>This event is open to everyone. The public page needs no account.</p>
              <CopyLink url={url(`/e/${event.slug}`)} />
            </div>
          ) : null}

          {visiting ? (
            <div className="evx-visit">
              <b>Visiting {village?.name}</b>
              <p>The Local Admins will see you are coming and can introduce you to members.</p>
            </div>
          ) : null}
        </aside>
      </div>
    </WorkspaceShell>
  );
}
