import Link from "next/link";
import { requestTime } from "@/lib/now";
import { createClient } from "@/lib/supabase/server";
import { EVENT_COLUMNS } from "@/lib/events";
import { requireAdmin } from "@/lib/access";
import { whenText, priceText, type EventRow } from "@/lib/events";
import { Ic } from "@/components/icon";
import { EventCard, timeOnly } from "@/components/event-card";

export const metadata = { title: "Events, Admin" };

const WHEN = [
  ["upcoming", "Coming up"],
  ["past", "Already happened"],
  ["all", "All"],
] as const;

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; when?: string }>;
}) {
  const admin = await requireAdmin();
  const { q = "", when = "upcoming" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .order("starts_at", { ascending: when === "upcoming" })
    .limit(120);
  const now = new Date().toISOString();
  if (when === "upcoming") query = query.gte("starts_at", now);
  if (when === "past") query = query.lt("starts_at", now);
  const term = q.trim().replace(/[%,()]/g, " ");
  if (term) query = query.or(`title.ilike.%${term}%,venue.ilike.%${term}%`);

  const [{ data: events }, { data: villages }, { data: registrations }] = await Promise.all([
    query,
    supabase.from("villages").select("id, name"),
    supabase.from("event_registrations").select("event_id, status"),
  ]);

  const rows = ((events ?? []) as EventRow[]).filter(
    (event) =>
      admin.isGlobal ||
      !event.village_id ||
      admin.villageIds.includes(event.village_id)
  );

  const villageName = (id: string | null) =>
    villages?.find((v) => v.id === id)?.name ?? null;
  const taken = (eventId: string) =>
    (registrations ?? []).filter((r) => r.event_id === eventId && r.status === "confirmed").length;
  const link = (next: Record<string, string>) => {
    const params = new URLSearchParams({ q, when, ...next });
    for (const [k, v] of [...params.entries()]) if (!v) params.delete(k);
    return `/admin/events?${params.toString()}`;
  };

  return (
    <main className="wrap">
      <section className="sec">
        <h1>Events</h1>
        <p className="lead">What is on, who can register, and how full it is.</p>
        <p>
          <Link className="btn btn-primary" href="/admin/events/new">
            <Ic name="plus" />
            Create an event
          </Link>
        </p>
      </section>

      <div className="ws-tools">
        <form className="searchrow">
          <label className="input">
            <Ic name="search" />
            <input name="q" defaultValue={q} placeholder="Search by title or venue" />
          </label>
          <input type="hidden" name="when" value={when} />
        </form>
        <div className="filters">
          {WHEN.map(([key, label]) => (
            <Link key={key} className={`fchip ${when === key ? "on" : ""}`} href={link({ when: key })}>
              {label}
            </Link>
          ))}
        </div>
      </div>

      <p className="ed-count">
        {rows.length} event{rows.length === 1 ? "" : "s"}
        {term ? ` matching "${q.trim()}"` : ""}
      </p>

      {rows.length === 0 ? (
        <div className="tiles-empty">
          <Ic name="cal" />
          <div>{term ? "Nothing matches that." : "Nothing here yet. Create the first one."}</div>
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
                price={priceText(event)}
              />
            );
          })}
        </div>
      )}
    </main>
  );
}
