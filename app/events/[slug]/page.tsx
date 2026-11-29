import { WorkspaceShell } from "@/components/workspace-shell";
import { requestTime } from "@/lib/now";
import Link from "next/link";
import { Ic } from "@/components/icon";
import { Crumbs } from "@/components/crumbs";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import {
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
import { RegisterForm, CancelForm } from "../forms";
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
            .select("id, full_name, headline")
            .eq("id", event.host_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      event.village_id
        ? supabase
            .from("villages")
            .select("name")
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
        .select("id, full_name, headline")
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

  return (
    <WorkspaceShell kind="member" nav="/events">
        <Crumbs trail={[["Events", "/events"], [event.title]]} />
        <section className="ev-hero">
          <div
            className="ev-hero-photo"
            style={{ backgroundImage: `url('${(event.cover_url || "/brand/members.jpg").replace(/'/g, "%27")}')` }}
          />
          <div className="ev-hero-t">
            <span className={`ed-status ${visiting ? "re-wait" : "on"}`}>
              {village?.name ? `${village.name} Village` : "Every Village"}
              {event.visibility === "public" ? ", open to everyone" : ""}
            </span>
            <h1>{event.title}</h1>
            <p>
              <Ic name="clock" />
              {whenText(event)}
            </p>
            <p>
              <Ic name="pin" />
              {event.is_online ? "Online" : event.venue ?? "To be confirmed"}
            </p>
            <p>
              <Ic name="users" />
              {taken} of {event.capacity} going
              {host ? `, hosted by ${host.full_name}` : ""}
            </p>
          </div>
        </section>

        <section className="sec">
          <div className="gside">
            <div className="stack">
              <div className="panel">
                <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>
                  {event.description}
                </p>
              </div>

              <div className="panel">
                <h3>The detail</h3>
                <dl className="kv">
                  <dt>When</dt>
                  <dd>{whenText(event)}</dd>
                  <dt>Where</dt>
                  <dd>
                    {/* event_details only answers whoever runs the event, its
                        host, and a confirmed guest once the details are
                        released, so whatever it returns can be shown. */}
                    {event.is_online ? (
                      details?.online_url ? (
                        <a href={details.online_url} target="_blank" rel="noreferrer">
                          {details.online_url}
                        </a>
                      ) : going ? (
                        `Online. The link appears here ${event.release_hours ?? 48} hours before, and comes by email.`
                      ) : (
                        "Online. The link goes to people whose place is confirmed."
                      )
                    ) : details?.address ? (
                      `${event.venue ?? ""}. ${details.address}`
                    ) : going && !detailsOut ? (
                      `${event.venue ?? "To be confirmed"}. The full address appears here ${event.release_hours ?? 48} hours before, and comes by email.`
                    ) : going ? (
                      event.venue ?? "To be confirmed"
                    ) : (
                      `${event.venue ?? "To be confirmed"}. The full address goes to people whose place is confirmed.`
                    )}
                  </dd>
                  <dt>Host</dt>
                  <dd>
                    {host ? (
                      <Link href={`/members/${host.id}`}>{host.full_name}</Link>
                    ) : (
                      "The Local Admins"
                    )}
                  </dd>
                  <dt>Who can register</dt>
                  <dd>
                    {audienceText(event, audienceName)}
                    {event.requires_approval
                      ? ". The host approves each registration."
                      : ""}
                  </dd>
                  <dt>Price</dt>
                  <dd>
                    {priceText(event, paying)}
                    {!paying && memberSaving(event)
                      ? `. ${memberSaving(event)}`
                      : ""}
                  </dd>
                  <dt>Places</dt>
                  <dd>
                    {taken} of {event.capacity} taken
                    {event.visitor_places
                      ? `. ${event.visitor_places} kept for visiting members.`
                      : ""}
                  </dd>
                </dl>
              </div>

              {isOver || (photos ?? []).length ? (
                <div className="panel">
                  <h3>Photographs</h3>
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
                </div>
              ) : null}

              <div className="panel">
                <h3>Going</h3>
                {event.show_guest_list ? (
                  (guestProfiles ?? []).length === 0 ? (
                    <p className="muted small" style={{ marginTop: 8 }}>
                      Nobody yet. Be the first.
                    </p>
                  ) : (
                    <div className="divide" style={{ marginTop: 12 }}>
                      {(guestProfiles ?? []).map((person) => (
                        <Link
                          className="li linkrow"
                          key={person.id}
                          href={`/members/${person.id}`}
                        >
                          <div>
                            <b>{person.full_name}</b>
                            <div className="muted small">{person.headline}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )
                ) : (
                  <p className="muted small" style={{ marginTop: 8 }}>
                    The host keeps the guest list private for this event.{" "}
                    {taken} people are registered.
                  </p>
                )}
              </div>
            </div>

            <div className="stack">
              <div className="panel">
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
                      <p>
                        <a className="btn btn-ghost" href={`/events/${event.slug}/calendar`}>
                          Add to calendar
                        </a>
                      </p>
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

              {visiting ? (
                <div className="panel panel-wash">
                  <h3>Visiting {village?.name}</h3>
                  <p className="muted small" style={{ marginTop: 8 }}>
                    The Local Admins will see you are coming and can introduce
                    you to members.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </WorkspaceShell>
  );
}