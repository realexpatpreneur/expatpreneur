import Link from "next/link";
import { Ic } from "@/components/icon";
import { Empty } from "@/components/empty";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { audienceNameOf, whenText, priceText, audienceText, type EventRow, EVENT_COLUMNS } from "@/lib/events";
import { DecisionButtons, CheckInButton } from "../forms";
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
    </main>
  );
}