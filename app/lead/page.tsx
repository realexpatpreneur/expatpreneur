import { bannerStyle, circleBanner } from "@/lib/banner";
import { AddPanel } from "@/components/edit-row";
import { WorkspaceShell, PageHead } from "@/components/workspace-shell";
import { Ic } from "@/components/icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { sessionWhen } from "@/lib/live";
import { OpenRoomForm } from "./forms";

export const metadata = { title: "What you run, ExpatPreneurs Global" };

const roleLabel: Record<string, string> = {
  local_admin: "Local Admin",
  circle_host: "Circle Host",
  industry_lead: "Industry Lead",
  pod_lead: "Pod Lead",
  educator: "Educator",
};

export default async function LeadPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const member = await requireMember("/lead");
  const supabase = await createClient();

  const [{ data: everything }, { data: roles }] = await Promise.all([
    supabase
      .from("my_leadership")
      .select("role, kind, thing_id, thing_name, people")
      .eq("profile_id", member.id),
    supabase
      .from("member_roles")
      .select("role")
      .eq("profile_id", member.id)
      .is("ended_at", null),
  ]);

  // Pods and Industry Groups have their own workspace now, so Leader
  // tools is the Circles a member hosts.
  const leadership = (everything ?? []).filter((l) => l.kind !== "pod" && l.kind !== "group");

  const isEducator = (roles ?? []).some((r) =>
    ["educator", "global_admin"].includes(r.role)
  );

  if (!(leadership ?? []).length && !isEducator) {
    return (
      <WorkspaceShell kind="lead">
        <PageHead
          title="Nothing to run yet"
          sub="This is where Circle Hosts and Educators find what they are responsible for. Pod and Industry Group leads have the Pods and Groups workspace. Roles are given by the Global team, and reviewed once a year."
        />
        <Link className="btn btn-ghost" href="/home">
          Back to home
        </Link>
      </WorkspaceShell>
    );
  }

  const circleIds = (leadership ?? [])
    .filter((l) => l.kind === "circle")
    .map((l) => l.thing_id);
  const [{ data: circleMembers }, { data: sessions }] = await Promise.all([
    circleIds.length
      ? supabase
          .from("profiles")
          .select("id, full_name, headline, circle_id, status")
          .in("circle_id", circleIds)
          .eq("status", "active")
      : Promise.resolve({ data: [] }),
    supabase
      .from("live_sessions")
      .select("id, slug, title, scheduled_start, scheduled_end, timezone, status")
      .eq("created_by", member.id)
      .in("status", ["scheduled", "live"])
      .order("scheduled_start")
      .limit(5),
  ]);

  const things = (leadership ?? []).map((l) => ({
    value: `${l.kind}:${l.thing_id}`,
    label: `${l.thing_name}, ${l.people} ${l.people === 1 ? "member" : "members"}`,
  }));

  return (
    <WorkspaceShell kind="lead">
        <PageHead
          title="What you run"
          sub="The people you look after. You see only what you lead."
          actions={
            things.length ? (
              <AddPanel label="Open a room">
                <OpenRoomForm things={things} />
              </AddPanel>
            ) : null
          }
        />
        {done ? (
          <div className="flag ok">
            <Ic name="check" />
            <span>Scheduled.</span>
          </div>
        ) : null}


        <section className="sec">
          <div className="cc-grid">
            {(leadership ?? []).map((l) => (
              <article className="cc" key={`${l.kind}-${l.thing_id}`}>
                <div className="cc-banner" style={bannerStyle(circleBanner(l.thing_id, null))}>
                  <span className="cc-state">{roleLabel[l.role] ?? l.role}</span>
                  <b>{l.thing_name}</b>
                  <span>
                    {l.people} {l.people === 1 ? "member" : "members"}
                  </span>
                </div>
              </article>
            ))}
            {isEducator ? (
              <Link className="cc" href="/educator" style={{ textDecoration: "none" }}>
                <div className="cc-banner" style={bannerStyle("/brand/cafe.jpg")}>
                  <span className="cc-state">Educator</span>
                  <b>Your courses</b>
                  <span>Write and publish them here</span>
                </div>
              </Link>
            ) : null}
          </div>
        </section>

        <section className="sec">
          <div className={circleIds.length ? "gside" : "g2"}>
            <div className="stack">
              {circleIds.length ? (
                <div className="panel">
                  <h3>Your Circle</h3>
                  <p className="muted small" style={{ marginTop: 8 }}>
                    A message from you beats any reminder.
                  </p>
                  <div className="divide" style={{ marginTop: 12 }}>
                    {(circleMembers ?? []).map((person) => (
                      <div className="li linkrow" key={person.id}>
                        <div>
                          <b>{person.full_name}</b>
                          <div className="muted small">{person.headline}</div>
                        </div>
                        <div className="rowmeta">
                          <Link className="btn btn-ghost" href={`/messages/${person.id}`}>
                            Message
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

            </div>

            <div className="stack">
              {(sessions ?? []).length ? (
                <div className="panel">
                  <h3>Rooms you opened</h3>
                  <div className="divide" style={{ marginTop: 12 }}>
                    {(sessions ?? []).map((session) => (
                      <Link
                        className="li linkrow"
                        key={session.id}
                        href={`/live/${session.slug}`}
                      >
                        <div>
                          <b>{session.title}</b>
                          <div className="muted small">{sessionWhen(session)}</div>
                        </div>
                        <div className="rowmeta">
                          <span
                            className={`chip ${session.status === "live" ? "chip-mint" : ""}`}
                          >
                            {session.status}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="panel">
                <h3>What the role is</h3>
                <p className="muted small" style={{ marginTop: 8 }}>
                  Turn up, notice who has gone quiet, make introductions.
                </p>
              </div>
            </div>
          </div>
        </section>
      </WorkspaceShell>
  );
}