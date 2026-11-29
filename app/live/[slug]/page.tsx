import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import {
  sessionWhen,
  joinBlock,
  doorsOpen,
  phaseOf,
  roleLabel,
  type LiveSession,
} from "@/lib/live";
import {
  KnockButton,
  LeaveButton,
  DoorDecision,
  RoleSelect,
  SessionControls,
  RecordingControls,
  StreamingControls,
  BreakoutPanel,
  QuestionsPanel,
  CancelSessionButton,
} from "../forms";
import { recordingReady } from "@/lib/egress";
import { createAdminClient } from "@/lib/supabase/admin";
import { Ic } from "@/components/icon";

export default async function LiveSessionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const member = await requireMember("/live");
  const supabase = await createClient();

  const { data } = await supabase
    .from("live_sessions")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) notFound();
  const session = data as LiveSession;

  // A room a host opened and never ended closes itself once its hours are
  // over, so it stops saying "happening now" to everyone who opens it.
  const phase = phaseOf(session);
  if (session.status === "live" && phase === "ended") {
    const endedAt = session.scheduled_end ?? new Date().toISOString();
    await createAdminClient()
      .from("live_sessions")
      .update({ status: "ended", ended_at: endedAt })
      .eq("id", session.id)
      .eq("status", "live");
    session.status = "ended";
    session.ended_at = endedAt;
  }

  // The database answers both of these, so the page and the rules can
  // never drift apart.
  const [{ data: role }, { data: allowed }] = await Promise.all([
    supabase.rpc("session_role_for", { s: session }),
    supabase.rpc("can_join_session", { s: session }),
  ]);

  const myRole = (role as string) ?? "participant";
  const isHost = ["host", "cohost"].includes(myRole);

  const [{ data: participants }, { data: village }, { data: event }] =
    await Promise.all([
      supabase
        .from("session_participants")
        .select("id, profile_id, guest_name, role, state, joined_at")
        .eq("session_id", session.id)
        .order("created_at"),
      session.village_id
        ? supabase
            .from("villages")
            .select("name")
            .eq("id", session.village_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      session.event_id
        ? supabase
            .from("events")
            .select("slug, title")
            .eq("id", session.event_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  // Hosts see the recording and the places it is being sent. Nobody else
  // can even read those rows.
  const [{ data: recordings }, { data: targets }] = isHost
    ? await Promise.all([
        supabase
          .from("session_recordings")
          .select("id, status, url, media_item_id")
          .eq("session_id", session.id)
          .order("created_at", { ascending: false })
          .limit(1),
        supabase
          .from("stream_targets")
          .select("id, platform, status")
          .eq("session_id", session.id),
      ])
    : [{ data: [] }, { data: [] }];

  const [{ data: breakouts }, { data: seatsTaken }, { data: questions }] =
    await Promise.all([
      supabase
        .from("breakout_rooms")
        .select("id, name, topic, open")
        .eq("session_id", session.id)
        .order("position"),
      supabase.from("breakout_assignments").select("room_id"),
      supabase
        .from("session_questions")
        .select("id, body, answered_at, profile_id, created_at")
        .eq("session_id", session.id)
        .order("created_at"),
    ]);

  const ids = (participants ?? [])
    .map((p) => p.profile_id)
    .filter(Boolean) as string[];
  const askerIds = (questions ?? [])
    .map((q) => q.profile_id)
    .filter(Boolean) as string[];

  const everyone = [...new Set([...ids, ...askerIds])];

  const { data: people } = everyone.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, headline")
        .in("id", everyone)
    : { data: [] };

  const nameOf = (row: { profile_id: string | null; guest_name: string | null }) =>
    row.guest_name ??
    people?.find((p) => p.id === row.profile_id)?.full_name ??
    "A member";

  const mine = (participants ?? []).find((p) => p.profile_id === member.id);
  const waiting = (participants ?? []).filter((p) => p.state === "waiting");
  const inside = (participants ?? []).filter((p) => p.state === "admitted");
  const blocked = joinBlock(session, member, isHost) ?? (allowed ? null : "This room is not open to you.");
  const open = doorsOpen(session);

  const PHASE = {
    live: "Live now",
    upcoming: "Coming up",
    ended: "Finished",
    cancelled: "Called off",
  } as const;
  const over = phase === "ended" || phase === "cancelled";

  const who =
    session.visibility === "public" && session.allow_guests
      ? "Anyone with the link, whether they are a member or not."
      : session.audience === "global"
        ? session.tier === "paid"
          ? "Village Members from every Village."
          : "Members from every Village."
        : session.audience === "circle"
          ? "One Circle."
          : `${village?.name ?? "This Village"}, and Village Members visiting from elsewhere.`;

  const recordingLine =
    session.recording === "off"
      ? "Not recorded"
      : session.recording === "always"
        ? "Recorded, and everyone is told when it starts"
        : "Recorded if the host chooses, and everyone is told";

  // What this person can do now, in the order they would do it.
  const action = over ? (
    <div className="lr-say lr-done">
      <span className="lr-doneic">
        <Ic name={phase === "cancelled" ? "x" : "check"} />
      </span>
      <b>{phase === "cancelled" ? "This session was called off." : "This session has finished."}</b>
      <span>Nobody can join it now. Other rooms are on the Live rooms page.</span>
      <Link className="btn btn-ghost" href="/live">
        See other live rooms
      </Link>
    </div>
  ) : blocked ? (
    <div className="lr-say">
      <b>{blocked}</b>
      <Link className="btn btn-ghost" href="/upgrade">
        See Village Membership
      </Link>
    </div>
  ) : isHost ? (
    <div className="lr-buttons">
      <Link className="btn btn-primary lr-big" href={`/live/${slug}/room`}>
        <Ic name="video" />
        Enter the room
      </Link>
      {phase === "live" ? (
        <SessionControls sessionId={session.id} slug={slug} status="live" />
      ) : (
        <CancelSessionButton sessionId={session.id} slug={slug} />
      )}
    </div>
  ) : mine && ["admitted", "waiting"].includes(mine.state) ? (
    <div className="lr-buttons">
      {mine.state === "admitted" ? (
        <Link className="btn btn-primary lr-big" href={`/live/${slug}/room`}>
          <Ic name="video" />
          Enter the room
        </Link>
      ) : (
        <span className="lr-wait">Waiting to be let in</span>
      )}
      <LeaveButton sessionId={session.id} slug={slug} />
    </div>
  ) : !open ? (
    <div className="lr-say">
      <b>The doors open fifteen minutes before it starts.</b>
      <span>Come back then and you can knock.</span>
    </div>
  ) : (
    <div className="lr-buttons">
      <KnockButton
        sessionId={session.id}
        slug={slug}
        lobby={session.lobby}
        label={session.lobby ? "Knock on the door" : "Join the room"}
      />
    </div>
  );

  return (
    <WorkspaceShell kind="member" nav="/live">
      <div className="lr">
        <section className="sec">
          <Link className="lr-back" href="/live">
            <Ic name="back" />
            Live rooms
          </Link>

          <div className={`lr-hero lr-${phase}`}>
            <div className="lr-hero-text">
              <div className="lr-tags">
                <span className="lr-phase">
                  <i />
                  {PHASE[phase]}
                </span>
                {village?.name ? <span className="lr-tag">{village.name}</span> : null}
                {session.tier === "paid" ? <span className="lr-tag">Village Members</span> : null}
                {session.recording !== "off" ? <span className="lr-tag">Recorded</span> : null}
              </div>
              <h1>{session.title}</h1>
              <p className="lr-when">
                <Ic name="cal" />
                {sessionWhen(session)}
              </p>
              {event ? (
                <p className="lr-part">
                  Part of <Link href={`/events/${event.slug}`}>{event.title}</Link>
                </p>
              ) : null}
              {session.purpose ? <p className="lr-purpose">{session.purpose}</p> : null}
            </div>
            <div className="lr-act">
              {isHost && !over ? (
                <span className="lr-act-note">
                  {phase === "live"
                    ? "You run this room. You do not knock."
                    : "You run this room. Going in opens it for everyone."}
                </span>
              ) : null}
              {action}
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="lr-grid">
            <div className="lr-main">
              <div className="lr-card">
                <div className="lr-cardhead">
                  <h3>People</h3>
                  <span className="lr-count">
                    {inside.length} in the room
                    {isHost ? `, ${waiting.length} at the door` : ""}
                  </span>
                </div>
                {isHost && waiting.length ? (
                  <div className="lr-people">
                    <span className="lr-sub">At the door</span>
                    {waiting.map((person) => (
                      <div className="lr-person" key={person.id}>
                        <span className="lr-av">{nameOf(person).slice(0, 1)}</span>
                        <b>{nameOf(person)}</b>
                        <DoorDecision participantId={person.id} slug={slug} state={person.state} />
                      </div>
                    ))}
                  </div>
                ) : null}
                {inside.length ? (
                  <div className="lr-people">
                    {isHost && waiting.length ? <span className="lr-sub">In the room</span> : null}
                    {inside.map((person) => (
                      <div className="lr-person" key={person.id}>
                        <span className="lr-av">{nameOf(person).slice(0, 1)}</span>
                        <span>
                          <b>{nameOf(person)}</b>
                          <small>{roleLabel[person.role] ?? person.role}</small>
                        </span>
                        {isHost ? (
                          <RoleSelect participantId={person.id} slug={slug} role={person.role} />
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="lr-empty">
                    <Ic name="users" />
                    {over ? "Nobody is in the room." : isHost && waiting.length ? "Nobody in the room yet." : "Nobody here yet. People appear as they come in."}
                  </p>
                )}
              </div>

              <div className="lr-card">
                <div className="lr-cardhead">
                  <h3>Questions</h3>
                  {(questions ?? []).length ? (
                    <span className="lr-count">{(questions ?? []).length} asked</span>
                  ) : null}
                </div>
                <QuestionsPanel
                  sessionId={session.id}
                  slug={slug}
                  isHost={isHost}
                  closed={over}
                  questions={(questions ?? []).map((q) => ({
                    id: q.id,
                    body: q.body,
                    answered_at: q.answered_at,
                    asker: people?.find((p) => p.id === q.profile_id)?.full_name ?? "A member",
                  }))}
                />
              </div>

              {isHost && !over ? (
                <div className="lr-card">
                  <div className="lr-cardhead">
                    <h3>Tables</h3>
                  </div>
                  <p className="lr-lead">
                    Break a big room into small ones. People go to their table when they
                    rejoin, and come back when you call them.
                  </p>
                  <BreakoutPanel
                    sessionId={session.id}
                    slug={slug}
                    rooms={(breakouts ?? []).map((room) => ({
                      id: room.id,
                      name: room.name,
                      topic: room.topic,
                      open: room.open,
                      seats: (seatsTaken ?? []).filter((s) => s.room_id === room.id).length,
                    }))}
                  />
                </div>
              ) : null}
            </div>

            <aside className="lr-side">
              <div className="lr-card">
                <div className="lr-cardhead">
                  <h3>The room</h3>
                </div>
                <dl className="lr-facts">
                  <div>
                    <dt><Ic name="user" />Your role</dt>
                    <dd>{roleLabel[myRole] ?? myRole}</dd>
                  </div>
                  <div>
                    <dt><Ic name="lock" />Lobby</dt>
                    <dd>{session.lobby ? "A host lets people in one by one" : "Anyone allowed walks straight in"}</dd>
                  </div>
                  <div>
                    <dt><Ic name="users" />Room size</dt>
                    <dd>Up to {session.max_participants}</dd>
                  </div>
                  <div>
                    <dt><Ic name="mic" />Recording</dt>
                    <dd>{recordingLine}</dd>
                  </div>
                  <div>
                    <dt><Ic name="globe" />Who can be here</dt>
                    <dd>{who}</dd>
                  </div>
                </dl>
                <p className="lr-note">
                  Camera, microphone, screen share and chat. Hosts can mute someone, give
                  them the floor or remove them.
                </p>
              </div>

              {isHost && session.recording !== "off" ? (
                <div className="lr-card">
                  <div className="lr-cardhead">
                    <h3>Recording</h3>
                  </div>
                  {recordingReady ? (
                    <>
                      <p className="lr-lead">
                        Everyone in the room is told when it starts. The file lands in our
                        own storage, and only the people this session was open to can watch
                        it. Recordings are kept for six months unless you publish one into
                        Watch and Listen, which keeps it for good.
                      </p>
                      <RecordingControls
                        sessionId={session.id}
                        slug={slug}
                        recording={(recordings ?? [])[0] ?? null}
                      />
                    </>
                  ) : (
                    <p className="lr-lead">Recording needs the storage keys before it can run.</p>
                  )}
                </div>
              ) : null}

              {isHost && !over ? (
                <div className="lr-card">
                  <div className="lr-cardhead">
                    <h3>Streaming out</h3>
                  </div>
                  <p className="lr-lead">
                    Send the room to YouTube, LinkedIn or anywhere that takes RTMP, to more
                    than one at a time.
                  </p>
                  <StreamingControls sessionId={session.id} slug={slug} targets={targets ?? []} />
                </div>
              ) : null}
            </aside>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}
