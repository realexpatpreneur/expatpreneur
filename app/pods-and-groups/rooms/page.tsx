import Link from "next/link";
import { WorkspaceShell, PageHead } from "@/components/workspace-shell";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { sessionWhen } from "@/lib/live";
import { whatILead, KIND_WORD } from "@/lib/pg";
import { OpenRoomForm } from "@/app/lead/forms";

export const metadata = { title: "Meetings, Pods and Groups" };

// Meetings for what this member leads: the coming ones, and a form to
// schedule the next. The room is private to the people in it.
export default async function RoomsPage({ searchParams }: { searchParams: Promise<{ for?: string; done?: string }> }) {
  const me = await requireMember("/pods-and-groups/rooms");
  const { for: chosen, done } = await searchParams;
  const { things } = await whatILead(me.id);
  const supabase = await createClient();
  const ids = things.map((t) => t.id);
  const { data: sessions } = ids.length
    ? await supabase
        .from("live_sessions")
        .select("id, slug, title, scheduled_start, scheduled_end, timezone, status, audience, audience_id")
        .in("audience_id", ids)
        .in("status", ["scheduled", "live"])
        .order("scheduled_start")
        .limit(20)
    : { data: [] };

  // The one asked for first, so "Schedule a meeting" on a Pod lands on it.
  const options = things
    .map((t) => ({ value: `${t.kind}:${t.id}`, label: `${t.name}, ${KIND_WORD[t.kind]}` }))
    .sort((a, b) => (a.value === chosen ? -1 : b.value === chosen ? 1 : 0));

  return (
    <WorkspaceShell kind="pg">
      <PageHead title="Meetings" sub="A private room for the people in a Pod or Group. They see it on their Live page and get a reminder." />
      {done ? <div className="flag ok">Scheduled. The people in it can see it now.</div> : null}

      <div className="pgx-two">
        <section className="tt-sec">
          <h2>Coming up</h2>
          {(sessions ?? []).length ? (
            <div className="tg-rows">
              {(sessions ?? []).map((s) => {
                const t = things.find((x) => x.id === s.audience_id);
                return (
                  <Link className="tg-row" key={s.id} href={`/live/${s.slug}`}>
                    <span className="pgx-ic">
                      <Ic name="video" />
                    </span>
                    <span className="tg-row-t">
                      <b>{s.title}</b>
                      <small>{[t?.name, sessionWhen(s)].filter(Boolean).join(" · ")}</small>
                    </span>
                    {s.status === "live" ? <i className="pgx-res accepted">Live now</i> : null}
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="tt-none">Nothing scheduled.</p>
          )}
        </section>
        <section className="tt-sec">
          {options.length ? <OpenRoomForm things={options} back="/pods-and-groups/rooms" /> : <p className="tt-none">Lead a Pod or Group to schedule its meetings.</p>}
        </section>
      </div>
    </WorkspaceShell>
  );
}
