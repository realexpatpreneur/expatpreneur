import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Ic } from "@/components/icon";
import { requireMember } from "@/lib/member";
import { readableDate } from "@/lib/labels";
import { whatILead, people, KIND_WORD, STATUS_WORD, leadPage } from "@/lib/pg";
import { AskRow } from "./parts";

export const metadata = { title: "Pods and Groups, ExpatPreneurs Global" };

// The Pods and Industry Groups a member leads, across every Village:
// who is in each, who is waiting to join, and the way into each one.
export default async function PodsAndGroupsPage() {
  const me = await requireMember("/pods-and-groups");
  const { things, asks } = await whatILead(me.id);
  const waiting = asks.filter((a) => a.status === "waiting");
  const who = await people(waiting.slice(0, 6).map((a) => a.profile_id));
  const members = new Set(things.flatMap((t) => t.members)).size;

  if (!things.length) {
    return (
      <WorkspaceShell kind="pg">
        <div className="tt-empty">
          <span className="tt-empty-ic">
            <Ic name="users" />
          </span>
          <h1>Nothing to lead yet</h1>
          <p>
            This is where the leads of Pods and Industry Groups accept new members, look after the people in them and
            set them up. It fills in once the Global team names you as a lead, or approves a Pod you proposed.
          </p>
          <Link className="btn btn-primary" href="/pods/propose">
            Propose a Pod
          </Link>
        </div>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell kind="pg">
      <section className="tt-hero">
        <div>
          <span className="tt-kicker">
            <Ic name="users" />
            Pods and Groups
          </span>
          <h1>What you lead</h1>
          <p>Members from any Village can ask to join. You decide who comes in, and you look after them once they are.</p>
        </div>
        <div className="tt-stats">
          <span>
            <b>{things.length}</b>
            {things.length === 1 ? "you lead" : "you lead"}
          </span>
          <span>
            <b>{members}</b>
            {members === 1 ? "member" : "members"}
          </span>
          <span>
            <b>{waiting.length}</b>
            waiting
          </span>
        </div>
      </section>

      {waiting.length ? (
        <section className="tt-sec">
          <div className="pgx-head">
            <h2>Waiting for you</h2>
            {waiting.length > 6 ? <Link href="/pods-and-groups/requests">All {waiting.length} requests</Link> : null}
          </div>
          <div className="pgx-asks">
            {waiting.slice(0, 6).map((a) => (
              <AskRow key={a.id} ask={a} person={who.get(a.profile_id)} thing={things.find((t) => t.id === a.thing_id)} showThing />
            ))}
          </div>
        </section>
      ) : null}

      <section className="tt-sec">
        <h2>Yours</h2>
        <div className="pgx-cards">
          {things.map((t) => {
            const wait = waiting.filter((a) => a.thing_id === t.id).length;
            return (
              <Link className="pgx-card" href={leadPage(t)} key={`${t.kind}-${t.id}`}>
                <span className="pgx-card-top">
                  <i className={`pgx-kind ${t.kind}`}>{KIND_WORD[t.kind]}</i>
                  <i className={`pgx-status ${t.status}`}>{STATUS_WORD[t.status] ?? t.status}</i>
                </span>
                <b>{t.name}</b>
                {t.about ? <small className="pgx-about">{t.about}</small> : null}
                <span className="pgx-meta">
                  <span>
                    <Ic name="users" />
                    {t.kind === "pod" ? `${t.members.length} of ${t.capacity}` : `${t.members.length} ${t.members.length === 1 ? "member" : "members"}`}
                  </span>
                  {t.cadence ? (
                    <span>
                      <Ic name="clock" />
                      {t.cadence}
                    </span>
                  ) : null}
                  {t.ends_on ? <span>until {readableDate(t.ends_on)}</span> : null}
                </span>
                <span className="pgx-card-f">
                  {wait ? <em className="pgx-wait">{wait} waiting</em> : <span className="pgx-calm">Nobody waiting</span>}
                  <span className="pgx-go">
                    Manage
                    <Ic name="arrowr" />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </WorkspaceShell>
  );
}
