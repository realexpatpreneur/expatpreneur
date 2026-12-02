import Link from "next/link";
import { WorkspaceShell, PageHead } from "@/components/workspace-shell";
import { Av } from "@/components/bits";
import { requireMember, timeAgo } from "@/lib/member";
import { whatILead, people, KIND_WORD, leadPage } from "@/lib/pg";
import { AskRow } from "../parts";

export const metadata = { title: "Requests to join, Pods and Groups" };

const WORD: Record<string, string> = { accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn" };

// Every request to join what this member leads: the ones waiting, then
// the ones already answered.
export default async function RequestsPage() {
  const me = await requireMember("/pods-and-groups/requests");
  const { things, asks } = await whatILead(me.id);
  const waiting = asks.filter((a) => a.status === "waiting");
  const answered = asks.filter((a) => a.status !== "waiting").slice(0, 30);
  const who = await people([...waiting, ...answered].map((a) => a.profile_id));
  const thingOf = (id: string) => things.find((t) => t.id === id);

  return (
    <WorkspaceShell kind="pg">
      <PageHead title="Requests to join" sub="Members from any Village ask here. They get a notification with your answer, and the line you add if you add one." />

      <section className="tt-sec">
        <h2>Waiting ({waiting.length})</h2>
        {waiting.length ? (
          <div className="pgx-asks">
            {waiting.map((a) => (
              <AskRow key={a.id} ask={a} person={who.get(a.profile_id)} thing={thingOf(a.thing_id)} showThing />
            ))}
          </div>
        ) : (
          <p className="tt-none">Nobody is waiting. New requests show up here, and you get a notification.</p>
        )}
      </section>

      {answered.length ? (
        <section className="tt-sec">
          <h2>Answered</h2>
          <div className="tg-rows">
            {answered.map((a) => {
              const p = who.get(a.profile_id);
              const t = thingOf(a.thing_id);
              return (
                <div className="tg-row" key={a.id}>
                  <Av name={p?.full_name ?? "A member"} src={p?.avatar_url ?? null} />
                  <span className="tg-row-t">
                    <b>{p?.full_name ?? "A member"}</b>
                    <small>
                      {[t ? `${KIND_WORD[t.kind]}: ${t.name}` : null, a.decided_at ? timeAgo(a.decided_at) : timeAgo(a.created_at), a.answer ? `“${a.answer}”` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  <i className={`pgx-res ${a.status}`}>{WORD[a.status] ?? a.status}</i>
                  {t ? (
                    <Link className="btn btn-ghost btn-sm" href={leadPage(t)}>
                      Open
                    </Link>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </WorkspaceShell>
  );
}
