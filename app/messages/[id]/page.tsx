import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import { loadInbox } from "@/lib/messages";
import { firstName, profileOf } from "@/lib/names";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";
import { Inbox } from "../inbox";
import { ChatLog, Composer } from "../chat";

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = await requireMember("/messages");
  const supabase = await createClient();

  const { data: person } = await supabase
    .from("profiles")
    .select("id, full_name, headline, village_id, avatar_url")
    .eq("id", id)
    .maybeSingle();

  if (!person) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("id, sender_id, recipient_id, body, read_at, created_at")
    .or(`sender_id.eq.${id},recipient_id.eq.${id}`)
    .order("created_at");

  const thread = (messages ?? []).filter(
    (m) =>
      (m.sender_id === member.id && m.recipient_id === id) ||
      (m.sender_id === id && m.recipient_id === member.id)
  );

  // Mark what they sent as read.
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("sender_id", id)
    .eq("recipient_id", member.id)
    .is("read_at", null);

  const sameVillage = person.village_id === member.village_id;
  const [{ data: connection }, { data: village }, inbox] = await Promise.all([
    sameVillage
      ? Promise.resolve({ data: null })
      : supabase
          .from("connection_requests")
          .select("status")
          .or(
            `and(requester_id.eq.${member.id},recipient_id.eq.${id}),and(requester_id.eq.${id},recipient_id.eq.${member.id})`
          )
          .maybeSingle(),
    person.village_id
      ? supabase.from("villages").select("name").eq("id", person.village_id).maybeSingle()
      : Promise.resolve({ data: null }),
    loadInbox(supabase, member.id),
  ]);

  const canWrite = sameVillage || (isPaid(member) && connection?.status === "accepted");
  const first = firstName(person.full_name);

  // Opening a thread marks it read, so the list beside it should agree.
  const threads = inbox.threads.map((t) => (t.id === id ? { ...t, unread: false } : t));
  if (!threads.some((t) => t.id === id)) {
    threads.unshift({
      id,
      name: person.full_name,
      avatar: person.avatar_url ?? null,
      body: "New conversation",
      created_at: new Date().toISOString(),
      unread: false,
      mine: false,
    });
  }

  return (
    <WorkspaceShell kind="member" nav="/messages">
      <div className="cx-app cx-at-thread">
        <Inbox threads={threads} requests={inbox.requests} active={id} />

        <section className="cx-pane">
          <header className="cx-head">
            <Link className="cx-back" href="/messages" aria-label="All messages">
              <Ic name="back" />
            </Link>
            <Link className="cx-who" href={`/members/${person.id}`}>
              <Av name={person.full_name} src={person.avatar_url ?? null} />
              <span>
                <b>{person.full_name}</b>
                <small>
                  {[person.headline, village?.name].filter(Boolean).join(" · ")}
                </small>
              </span>
            </Link>
            <Link className="btn btn-ghost btn-sm cx-profile" href={`/members/${person.id}`}>
              {profileOf(person.full_name)}
            </Link>
          </header>

          <ChatLog
            them={first}
            messages={thread.map((m) => ({
              id: m.id,
              mine: m.sender_id === member.id,
              body: m.body,
              created_at: m.created_at,
              read_at: m.read_at,
            }))}
            empty={
              <div className="cx-hello">
                <Av name={person.full_name} src={person.avatar_url ?? null} className="av-lg" />
                <h2>Say hello to {first}</h2>
                <p>
                  {sameVillage
                    ? `You are both in ${village?.name ?? "the same Village"}, so you can write straight away.`
                    : "Nothing said yet."}
                </p>
              </div>
            }
          />

          {canWrite ? (
            <Composer recipientId={person.id} them={first} />
          ) : (
            <div className="cx-closed">
              <Ic name="lock" />
              <p>
                {connection?.status === "pending"
                  ? `Your request is with ${first}. You can write once they accept.`
                  : `${first} is in another Village. Members there are reached through a request, with Village Membership.`}
              </p>
              <Link className="btn btn-ghost btn-sm" href={`/members/${person.id}`}>
                {profileOf(person.full_name)}
              </Link>
            </div>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
