import { WorkspaceShell } from "@/components/workspace-shell";
import { Empty } from "@/components/empty";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { sessionWhen, joinBlock, phaseOf, type LiveSession } from "@/lib/live";

export const metadata = { title: "Live rooms, ExpatPreneurs Global" };

export default async function LivePage() {
  const member = await requireMember("/live");
  const supabase = await createClient();

  const { data: sessions } = await supabase
    .from("live_sessions")
    .select("*")
    .in("status", ["scheduled", "live"])
    .order("scheduled_start")
    .limit(40);

  const { data: villages } = await supabase.from("villages").select("id, name");
  const villageName = (id: string | null) =>
    villages?.find((v) => v.id === id)?.name ?? "Every Village";

  const rows = (sessions ?? []) as LiveSession[];

  // A room is only happening now while it is also within its own hours,
  // and one whose hours have passed is neither now nor coming up.
  const live = rows.filter((s) => phaseOf(s) === "live");
  const upcoming = rows.filter((s) => phaseOf(s) === "upcoming");

  const card = (session: LiveSession) => {
    const blocked = joinBlock(session, member, false);
    return (
      <Link className="li linkrow" key={session.id} href={`/live/${session.slug}`}>
        <div>
          <b>{session.title}</b>
          <div className="muted small">
            {sessionWhen(session)}. {villageName(session.village_id)}.
          </div>
        </div>
        <div className="rowmeta">
          {phaseOf(session) === "live" ? (
            <span className="chip chip-mint">Happening now</span>
          ) : null}
          {blocked ? <span className="chip chip-sun">{blocked}</span> : null}
          {session.recording !== "off" ? (
            <span className="chip">Recorded</span>
          ) : null}
        </div>
      </Link>
    );
  };

  return (
    <WorkspaceShell kind="member" nav="/live">
        <section className="sec">
          <h1>Live rooms</h1>
          <p className="lead">
            Roundtables, clinics and Circle calls. The same rules as
            everywhere else: your Village is open to you, the rest comes with
            Village Membership.
          </p>
        </section>

        {live.length ? (
          <section className="sec">
            <h2>Happening now</h2>
            <div className="divide">{live.map(card)}</div>
          </section>
        ) : null}

        <section className="sec">
          <h2>Coming up</h2>
          {upcoming.length === 0 ? (
            <Empty line="Nothing scheduled. Your Local Admin opens these." />
          ) : (
            <div className="divide">{upcoming.map(card)}</div>
          )}
        </section>
      </WorkspaceShell>
  );
}