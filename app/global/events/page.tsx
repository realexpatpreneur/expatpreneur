import Link from "next/link";
import { requestTime } from "@/lib/now";
import { createClient } from "@/lib/supabase/server";
import { requireGlobal } from "@/lib/access";
import { whenText } from "@/lib/events";
import { timeAgo } from "@/lib/member";
import { Crumbs } from "@/components/crumbs";
import { Ic } from "@/components/icon";
import { EventCard, timeOnly } from "@/components/event-card";

export const metadata = { title: "Events, the Global team" };

const WHEN = [
  ["upcoming", "Coming up"],
  ["past", "Already happened"],
  ["all", "All"],
] as const;

export default async function GlobalEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; when?: string; village?: string }>;
}) {
  await requireGlobal();
  const { q = "", when = "upcoming", village = "" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("events")
    .select("id, slug, title, starts_at, ends_at, timezone, venue, is_online, village_id, capacity, status, price_cents, currency, cover_url")
    .order("starts_at", { ascending: when === "upcoming" })
    .limit(120);
  const now = new Date().toISOString();
  if (when === "upcoming") query = query.gte("starts_at", now);
  if (when === "past") query = query.lt("starts_at", now);
  if (village === "online") query = query.is("village_id", null);
  else if (village) query = query.eq("village_id", village);
  const term = q.trim().replace(/[%,()]/g, " ");
  if (term) query = query.or(`title.ilike.%${term}%,venue.ilike.%${term}%`);

  const [{ data: events }, { data: villages }, { data: partners }, { data: registrations }] =
    await Promise.all([
      query,
      supabase.from("villages").select("id, name").neq("status", "archived").order("name"),
      supabase
        .from("partnered_events")
        .select("id, title, partner, village_id, proposed_by, status, created_at")
        .eq("status", "new")
        .order("created_at", { ascending: false }),
      supabase.from("event_registrations").select("event_id, status"),
    ]);

  const villageName = (id: string | null) =>
    villages?.find((v) => v.id === id)?.name ?? "Online";

  const taken = (eventId: string) =>
    (registrations ?? []).filter(
      (r) => r.event_id === eventId && r.status === "confirmed"
    ).length;

  const link = (next: Record<string, string>) => {
    const params = new URLSearchParams({ q, when, village, ...next });
    for (const [k, v] of [...params.entries()]) if (!v) params.delete(k);
    return `/global/events?${params.toString()}`;
  };

  const rows = events ?? [];

  return (
    <main className="wrap">
      <section className="sec">
        <Crumbs trail={[["The Global team", "/global"], ["Events"]]} />
        <h1>Events</h1>
        <p className="lead">Every event across the network.</p>
        <p>
          <Link className="btn btn-primary" href="/admin/events/new">
            <Ic name="plus" />
            Create an event
          </Link>
        </p>
      </section>

      {(partners ?? []).length ? (
        <Link className="m-strip" href="/global/partners" style={{ marginBottom: 20 }}>
          <span>
            <b>{(partners ?? []).length} partnered event{(partners ?? []).length === 1 ? "" : "s"}</b>{" "}
            waiting for approval
            {partners?.[0] ? `, the latest ${timeAgo(partners[0].created_at)}` : ""}
          </span>
          <span className="m-ulink" style={{ color: "#fff" }}>Review</span>
        </Link>
      ) : null}

      <div className="ws-tools">
        <form className="searchrow">
          <label className="input">
            <Ic name="search" />
            <input name="q" defaultValue={q} placeholder="Search by title or venue" />
          </label>
          <input type="hidden" name="when" value={when} />
          {village ? <input type="hidden" name="village" value={village} /> : null}
        </form>
        <div className="filters">
          {WHEN.map(([key, label]) => (
            <Link key={key} className={`fchip ${when === key ? "on" : ""}`} href={link({ when: key })}>
              {label}
            </Link>
          ))}
        </div>
      </div>
      <div className="ws-tools">
        <div className="filters">
          <Link className={`fchip ${village ? "" : "on"}`} href={link({ village: "" })}>
            Every Village
          </Link>
          {(villages ?? []).map((v) => (
            <Link key={v.id} className={`fchip ${village === v.id ? "on" : ""}`} href={link({ village: v.id })}>
              {v.name}
            </Link>
          ))}
          <Link className={`fchip ${village === "online" ? "on" : ""}`} href={link({ village: "online" })}>
            Online
          </Link>
        </div>
      </div>

      <p className="ed-count">
        {rows.length} event{rows.length === 1 ? "" : "s"}
        {term ? ` matching "${q.trim()}"` : ""}
      </p>

      {rows.length === 0 ? (
        <div className="tiles-empty">
          <Ic name="cal" />
          <div>{term ? "Nothing matches that." : "Nothing here yet."}</div>
        </div>
      ) : (
        <div className="evc-grid">
          {rows.map((event) => {
            const past = new Date(event.starts_at).getTime() < requestTime();
            return (
              <EventCard
                key={event.id}
                id={event.id}
                href={`/admin/events/${event.id}`}
                title={event.title}
                cover={event.cover_url}
                startsAt={event.starts_at}
                timezone={event.timezone}
                place={event.is_online && !event.venue ? "Online" : [villageName(event.village_id), event.venue].filter(Boolean).join(", ")}
                time={timeOnly(whenText(event))}
                past={past}
                status={
                  event.status === "cancelled"
                    ? { text: "Called off", tone: "warn" }
                    : event.status !== "published"
                      ? { text: "Draft", tone: "off" }
                      : past
                        ? null
                        : { text: "Published", tone: "on" }
                }
                taken={taken(event.id)}
                capacity={event.capacity}
                price={event.price_cents ? `${(event.price_cents / 100).toFixed(0)} ${event.currency}` : "Free"}
              />
            );
          })}
        </div>
      )}
    </main>
  );
}
