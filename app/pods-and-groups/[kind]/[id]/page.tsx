import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Crumbs } from "@/components/crumbs";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireMember, timeAgo } from "@/lib/member";
import { readableDate } from "@/lib/labels";
import { whatILead, people, KIND_WORD, STATUS_WORD, memberPage } from "@/lib/pg";
import { AskRow } from "../../parts";
import { Remove, JoinMine, Settings } from "../../forms";

export const metadata = { title: "Pods and Groups, ExpatPreneurs Global" };

// One Pod or Industry Group, for its lead: who is waiting, who is in it,
// and how it is set up.
export default async function OneThingPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if ((kind !== "pod" && kind !== "group") || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const me = await requireMember(`/pods-and-groups/${kind}/${id}`);
  const { things, asks } = await whatILead(me.id);
  const thing = things.find((t) => t.kind === kind && t.id === id);
  if (!thing) notFound();

  const supabase = await createClient();
  const [{ data: room }, { data: joinedRows }] = await Promise.all([
    supabase.from(kind === "pod" ? "pod_rooms" : "group_rooms").select("whatsapp_url").eq("id", id).maybeSingle(),
    supabase
      .from(kind === "pod" ? "pod_members" : "group_members")
      .select("profile_id, joined_at")
      .eq(kind === "pod" ? "pod_id" : "group_id", id),
  ]);
  const waiting = asks.filter((a) => a.thing_id === id && a.status === "waiting");
  const who = await people([...thing.members, ...waiting.map((a) => a.profile_id)]);
  const joinedAt = (pid: string) => (joinedRows ?? []).find((r) => r.profile_id === pid)?.joined_at ?? null;
  const inIt = thing.members.includes(me.id);
  const villages = new Set(thing.members.map((m) => who.get(m)?.village).filter(Boolean));

  return (
    <WorkspaceShell kind="pg">
      <Crumbs trail={[["Pods and Groups", "/pods-and-groups"], [thing.name]]} />
      <section className="pgx-top">
        <div>
          <span className="pgx-card-top">
            <i className={`pgx-kind ${thing.kind}`}>{KIND_WORD[thing.kind]}</i>
            <i className={`pgx-status ${thing.status}`}>{STATUS_WORD[thing.status] ?? thing.status}</i>
          </span>
          <h1>{thing.name}</h1>
          <p className="pgx-sub">
            {[
              thing.kind === "pod" ? `${thing.members.length} of ${thing.capacity} places taken` : `${thing.members.length} ${thing.members.length === 1 ? "member" : "members"}`,
              villages.size ? `from ${villages.size} ${villages.size === 1 ? "Village" : "Villages"}` : null,
              thing.cadence ? `meets ${thing.cadence}` : null,
              thing.ends_on ? `until ${readableDate(thing.ends_on)}` : null,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
        <div className="pgx-top-b">
          {room?.whatsapp_url ? (
            <a className="btn btn-ghost" href={room.whatsapp_url} target="_blank" rel="noreferrer">
              WhatsApp group
            </a>
          ) : null}
          <Link className="btn btn-ghost" href={memberPage(thing)}>
            See it as a member
          </Link>
          <Link className="btn btn-primary" href={`/pods-and-groups/rooms?for=${kind}:${id}`}>
            <Ic name="video" />
            Schedule a meeting
          </Link>
        </div>
      </section>

      {!inIt ? <JoinMine kind={kind} thingId={id} /> : null}

      <section className="tt-sec">
        <h2>Asking to join ({waiting.length})</h2>
        {waiting.length ? (
          <div className="pgx-asks">
            {waiting.map((a) => (
              <AskRow key={a.id} ask={a} person={who.get(a.profile_id)} />
            ))}
          </div>
        ) : (
          <p className="tt-none">Nobody is waiting. Members ask from {memberPage(thing)}.</p>
        )}
      </section>

      <section className="tt-sec">
        <h2>In it ({thing.members.length})</h2>
        {thing.members.length ? (
          <div className="tg-rows">
            {thing.members.map((pid) => {
              const p = who.get(pid);
              const at = joinedAt(pid);
              return (
                <div className="tg-row pgx-member" key={pid}>
                  <Av name={p?.full_name ?? "A member"} src={p?.avatar_url ?? null} />
                  <span className="tg-row-t">
                    <b>
                      {p?.full_name ?? "A member"}
                      {pid === me.id ? " (you)" : ""}
                    </b>
                    <small>{[p?.headline, p?.village ? `${p.village} Village` : null, at ? `joined ${timeAgo(at)}` : null].filter(Boolean).join(" · ")}</small>
                  </span>
                  {pid !== me.id ? (
                    <>
                      <Link className="btn btn-ghost btn-sm" href={`/messages/${pid}`}>
                        Message
                      </Link>
                      <Remove kind={kind} thingId={id} profileId={pid} name={p?.full_name ?? "them"} />
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="tt-none">Nobody yet. Accept a request and they appear here.</p>
        )}
      </section>

      <section className="tt-sec">
        <h2>Settings</h2>
        <div className="pgx-panel">
          <Settings
            kind={thing.kind}
            thingId={id}
            about={thing.about}
            status={thing.status}
            cadence={thing.cadence}
            capacity={thing.capacity}
            endsOn={thing.ends_on}
            whatsapp={room?.whatsapp_url ?? null}
            inIt={thing.members.length}
          />
          <p className="pgx-foot">
            The name and who leads it are set by the Global team. To hand it to somebody else, ask them under Groups and Pods.
          </p>
        </div>
      </section>
    </WorkspaceShell>
  );
}
