import Link from "next/link";
import { Ic } from "@/components/icon";
import { KindMark } from "@/components/tile";
import { Empty } from "@/components/empty";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { sessionWhen, roleLabel, phaseOf, type LiveSession } from "@/lib/live";
import { AddHostForm } from "./forms";

export const metadata = { title: "Live rooms, Admin" };

export default async function AdminLivePage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const admin = await requireAdmin();
  const supabase = await createClient();

  const [{ data: sessions }, { data: hosts }, { data: people }, { data: attendance }] =
    await Promise.all([
      supabase
        .from("live_sessions")
        .select("*")
        .order("scheduled_start", { ascending: false })
        .limit(40),
      supabase.from("session_hosts").select("session_id, profile_id, role"),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("status", "active")
        .order("full_name")
        .limit(300),
      supabase.from("session_attendance").select("session_id, attended, waiting"),
    ]);

  const rows = ((sessions ?? []) as LiveSession[]).filter(
    (s) => admin.isGlobal || !s.village_id || admin.villageIds.includes(s.village_id)
  );

  const nameOf = (id: string) =>
    people?.find((p) => p.id === id)?.full_name ?? "A member";

  return (
    <main className="wrap">
      <section className="sec">
        <h1>Live rooms</h1>
        <p className="lead">
          Roundtables, clinics and Circle calls.
        </p>
        {done ? <div className="flag ok">Saved.</div> : null}
        <p>
          <Link className="btn btn-primary" href="/admin/live/new">
            <Ic name="plus" />
            Schedule a session
          </Link>
        </p>
      </section>

      <section className="sec">
        {rows.length === 0 ? (
          <Empty line="Nothing scheduled yet." />
        ) : (
          <div className="ed-list">
            {rows.map((session) => {
              const sessionHosts = (hosts ?? []).filter((h) => h.session_id === session.id);
              const counts = attendance?.find((a) => a.session_id === session.id);
              // Where it stands by its hours too, so one left open reads as ended.
              const phase = phaseOf(session);
              return (
                <details className="ed" key={session.id}>
                  <summary>
                    <KindMark icon="video" tone={phase === "live" ? "pink" : "blue"} />
                    <span className="ed-t">
                      <b>{session.title}</b>
                      <small>
                        {sessionWhen(session)}
                        {session.visibility === "public" ? ", public" : ", members"}
                        {counts ? `, ${counts.attended} attended` : ""}
                      </small>
                    </span>
                    <span className={`ed-status ${phase === "live" ? "on" : "off"}`}>
                      {phase === "live" ? "Live now" : phase === "ended" ? "Ended" : phase === "cancelled" ? "Called off" : "Scheduled"}
                    </span>
                    <span className="ed-edit">
                      Hosts
                      <Ic name="chevd" />
                    </span>
                  </summary>
                  <div className="ed-body">
                    <p className="muted small" style={{ margin: "0 0 12px" }}>
                      {sessionHosts.length
                        ? `Running it: ${sessionHosts
                            .map((h) => `${nameOf(h.profile_id)} (${roleLabel[h.role] ?? h.role})`)
                            .join(", ")}.`
                        : "Nobody added yet. Whoever holds the Village or Circle role still runs it."}
                    </p>
                    <AddHostForm sessionId={session.id} people={people ?? []} />
                    <p style={{ marginTop: 14 }}>
                      <Link className="btn btn-ghost" href={`/live/${session.slug}`}>
                        {phase === "ended" || phase === "cancelled" ? "See the room" : "Open the room"}
                        <Ic name="arrowr" />
                      </Link>
                    </p>
                  </div>
                </details>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}