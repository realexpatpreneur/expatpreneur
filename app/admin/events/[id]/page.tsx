import Link from "next/link";
import { Ic } from "@/components/icon";
import { Empty } from "@/components/empty";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { audienceNameOf, whenText, priceText, audienceText, type EventRow, EVENT_COLUMNS } from "@/lib/events";
import { DecisionButtons, CheckInButton, MessageGuestsForm, InviteForm } from "../forms";
import { Crumbs } from "@/components/crumbs";

export default async function AdminEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { id } = await params;
  const { done } = await searchParams;
  await requireAdmin();
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const event = data as EventRow;

  const [{ data: registrations }, { data: village }, { data: payments }] = await Promise.all([
    supabase
      .from("event_registrations")
      .select("id, profile_id, guest_name, guest_email, guest_company, guest_city, guest_hopes, status, is_visitor, note, checked_in_at")
      .eq("event_id", id)
      .order("created_at"),
    event.village_id
      ? supabase.from("villages").select("name").eq("id", event.village_id).maybeSingle()
      : Promise.resolve({ data: null }),
    // Who has paid, so a held place on a paid event is not confirmed by
    // mistake before the money has arrived.
    event.price_cents > 0
      ? supabase.from("payments").select("profile_id").eq("event_id", id).eq("status", "paid")
      : Promise.resolve({ data: [] as { profile_id: string | null }[] }),
  ]);
  const audienceName = await audienceNameOf(supabase, event);
  // What has been said to the guests, who has been invited, and how it
  // went (0103). Each comes back empty until that has run.
  const [{ data: messages }, { data: invites }, { data: feedback }] = await Promise.all([
    supabase.from("event_messages").select("id, audience, subject, sent_count, created_at").eq("event_id", id).order("created_at", { ascending: false }).limit(8),
    supabase.from("event_invites").select("email, created_at").eq("event_id", id).order("created_at", { ascending: false }).limit(200),
    supabase.from("event_feedback").select("rating, comment, created_at").eq("event_id", id).order("created_at", { ascending: false }).limit(200),
  ]);
  const ratings = (feedback ?? []).map((f) => f.rating as number);
  const average = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  const registeredEmails = new Set(
    (registrations ?? []).map((r) => String(r.guest_email ?? "").toLowerCase()).filter(Boolean)
  );
  const AUDIENCE_WORDS: Record<string, string> = { going: "Everyone going", waiting: "Waiting list", everyone: "Everybody registered" };

  const paidBy = new Set((payments ?? []).map((p) => p.profile_id).filter(Boolean));
  const STATUS_WORDS: Record<string, string> = {
    confirmed: "Going",
    pending: "Waiting for approval",
    waitlist: "On the waiting list",
    declined: "Declined",
    cancelled: "Cancelled",
  };

  const memberIds = (registrations ?? [])
    .map((r) => r.profile_id)
    .filter(Boolean) as string[];
  const { data: members } = memberIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, village_id")
        .in("id", memberIds)
    : { data: [] };

  const rows = registrations ?? [];
  const waiting = rows.filter((r) => r.status === "pending");
  const onWaitlist = rows.filter((r) => r.status === "waitlist");
  const confirmed = rows.filter((r) => r.status === "confirmed");
  const checkedIn = rows.filter((r) => r.checked_in_at);
  const nameOf = (row: (typeof rows)[number]) =>
    row.guest_name ??
    members?.find((m) => m.id === row.profile_id)?.full_name ??
    "A member";

  return (
    <main className="wrap">
      <Crumbs trail={[["Events", "/admin/events"], [event.title]]} />
      <section className="ev-hero">
        <div
          className="ev-hero-photo"
          style={{ backgroundImage: `url('${(event.cover_url || "/brand/members.jpg").replace(/'/g, "%27")}')` }}
        />
        <div className="ev-hero-t">
          <span className={`ed-status ${event.status === "published" ? "on" : "off"}`}>
            {event.status === "published" ? "Published" : event.status === "cancelled" ? "Called off" : "Draft"}
          </span>
          <h1>{event.title}</h1>
          <p>
            <Ic name="clock" />
            {whenText(event)}
          </p>
          <p>
            <Ic name="pin" />
            {event.venue ?? "Online"}
          </p>
          <p>
            <Ic name="card" />
            {priceText(event)}
          </p>
          <div className="ev-hero-do">
            <Link className="btn btn-primary" href={`/admin/events/${id}/edit`}>
              <Ic name="edit" />
              Edit
            </Link>
            <Link
              className="btn btn-ghost"
              href={event.visibility === "public" ? `/e/${event.slug}` : `/events/${event.slug}`}
            >
              {event.visibility === "public" ? "See the public page" : "See the member page"}
              <Ic name="arrowr" />
            </Link>
          </div>
        </div>
      </section>
      {done ? (
        <div className="flag ok" style={{ marginBottom: 16 }}>
          {done === "published" ? "Event published." : "Saved."}
        </div>
      ) : null}

      <section className="sec">
        <div className="g3 g4">
          <div className="panel">
            <h3>Registered</h3>
            <p className="lead" style={{ margin: 0 }}>
              {confirmed.length} of {event.capacity}
            </p>
          </div>
          <div className="panel">
            <h3>Waiting for approval</h3>
            <p className="lead" style={{ margin: 0 }}>
              {waiting.length}
            </p>
          </div>
          <div className="panel">
            <h3>On the waiting list</h3>
            <p className="lead" style={{ margin: 0 }}>
              {onWaitlist.length}
            </p>
          </div>
          <div className="panel">
            <h3>Checked in</h3>
            <p className="lead" style={{ margin: 0 }}>
              {checkedIn.length}
            </p>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="panel">
          <h3>Who can register</h3>
          <p className="muted small" style={{ marginTop: 8 }}>
            {audienceText(event, audienceName)}.{" "}
            {event.requires_approval
              ? "Each registration waits for your approval."
              : "Registration is immediate until the event is full."}{" "}
            {event.show_guest_list
              ? "The guest list is visible to everyone who registers."
              : "The guest list stays private."}
          </p>
        </div>
      </section>

      {waiting.length ? (
        <section className="sec">
          <h2>Waiting for approval</h2>
          <div className="divide">
            {waiting.map((row) => (
              <div className="li linkrow" key={row.id}>
                <div>
                  <b>{nameOf(row)}</b>
                  <div className="muted small">
                    {row.guest_email ?? ""}
                    {row.note ? ` ${row.note}` : ""}
                  </div>
                  {event.price_cents > 0 ? (
                    <span className={`chip ${row.profile_id && paidBy.has(row.profile_id) ? "chip-mint" : "chip-sun"}`}>
                      {row.profile_id && paidBy.has(row.profile_id) ? "Ticket paid" : "Not paid yet"}
                    </span>
                  ) : null}
                </div>
                <div className="rowmeta">
                  <DecisionButtons registrationId={row.id} eventId={id} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="sec">
        <h2>Guest list</h2>
        {rows.length === 0 ? (
          <Empty line="Nobody has registered yet." />
        ) : (
          <div className="divide">
            {rows.map((row) => (
              <div className="li linkrow" key={row.id}>
                <div>
                  <b>{nameOf(row)}</b>
                  <div className="muted small">
                    {row.guest_email
                      ? `Guest. ${row.guest_email}`
                      : row.is_visitor
                        ? "Visiting member"
                        : "Member"}
                    . {STATUS_WORDS[row.status] ?? row.status}.
                  </div>
                </div>
                <div className="rowmeta">
                  {row.status === "confirmed" ? (
                    <CheckInButton
                      registrationId={row.id}
                      eventId={id}
                      checkedIn={Boolean(row.checked_in_at)}
                    />
                  ) : (
                    <span className="chip">{STATUS_WORDS[row.status] ?? row.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="sec">
        <h2>Talk to your guests</h2>
        <div className="talk-grid">
          <div className="panel">
            <h3>Write to them</h3>
            <p className="muted small">Into their notifications, and by email.</p>
            <MessageGuestsForm eventId={id} />
            {(messages ?? []).length ? (
              <div className="talk-history">
                <h4>Sent</h4>
                {(messages ?? []).map((m) => (
                  <div key={m.id} className="talk-row">
                    <b>{m.subject}</b>
                    <span>
                      {AUDIENCE_WORDS[m.audience] ?? m.audience}, {m.sent_count} {m.sent_count === 1 ? "person" : "people"},{" "}
                      {new Date(m.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="panel">
            <h3>Invite people</h3>
            <p className="muted small">By email, with a link to {event.visibility === "public" ? "the public page" : "the event"}.</p>
            <InviteForm eventId={id} />
            {(invites ?? []).length ? (
              <div className="talk-history">
                <h4>
                  Invited, {(invites ?? []).length}, of whom{" "}
                  {(invites ?? []).filter((i) => registeredEmails.has(String(i.email).toLowerCase())).length} registered
                </h4>
                {(invites ?? []).slice(0, 12).map((i) => (
                  <div key={i.email} className="talk-row">
                    <b>{i.email}</b>
                    <span>{registeredEmails.has(String(i.email).toLowerCase()) ? "Registered" : "Invited"}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="panel">
            <h3>How it went</h3>
            {average === null ? (
              <p className="muted small">
                After the event, guests are asked for a rating out of five and a line or two. Their answers appear here.
              </p>
            ) : (
              <>
                <div className="fb-score">
                  <b>{average.toFixed(1)}</b>
                  <span aria-label={`${average.toFixed(1)} out of 5`}>
                    {"★★★★★".slice(0, Math.round(average))}
                    <i>{"★★★★★".slice(Math.round(average))}</i>
                  </span>
                  <small>
                    {ratings.length} {ratings.length === 1 ? "answer" : "answers"}
                  </small>
                </div>
                <div className="talk-history">
                  {(feedback ?? [])
                    .filter((f) => f.comment)
                    .slice(0, 12)
                    .map((f, n) => (
                      <div key={n} className="talk-row">
                        <b>{"★".repeat(f.rating as number)}</b>
                        <span>{f.comment}</span>
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
