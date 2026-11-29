import { WorkspaceShell } from "@/components/workspace-shell";
import { Empty } from "@/components/empty";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import { FollowForm, StepDone } from "../forms";
import { Crumbs } from "@/components/crumbs";
import { KindMark } from "@/components/tile";
import { Ic } from "@/components/icon";

export default async function PathwayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const member = await requireMember("/markets");
  const supabase = await createClient();

  const { data: pathway } = await supabase
    .from("market_pathways")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!pathway) notFound();

  const locked = pathway.tier === "paid" && !isPaid(member);

  const [{ data: steps }, { data: follow }, { data: progress }] =
    await Promise.all([
      supabase
        .from("pathway_steps")
        .select("*")
        .eq("pathway_id", pathway.id)
        .order("position"),
      supabase
        .from("pathway_followers")
        .select("started_at")
        .eq("pathway_id", pathway.id)
        .eq("profile_id", member.id)
        .maybeSingle(),
      supabase
        .from("pathway_step_progress")
        .select("step_id")
        .eq("profile_id", member.id),
    ]);

  // Who already knows this market, and what is being asked about it.
  const [{ data: knowers }, { data: questions }, { data: sellers }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, headline, village_id")
        .eq("status", "active")
        .contains("markets_known", [pathway.country])
        .limit(12),
      supabase
        .from("market_posts")
        .select("id, title, stage")
        .eq("country", pathway.country)
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("businesses")
        .select("id, slug, name, tagline")
        .contains("serves", [pathway.country])
        .limit(6),
    ]);

  const doneIds = new Set((progress ?? []).map((p) => p.step_id));

  const stepList = steps ?? [];
  const doneCount = stepList.filter((st) => doneIds.has(st.id)).length;
  const pct = stepList.length ? Math.round((doneCount / stepList.length) * 100) : 0;

  return (
    <WorkspaceShell kind="member" nav="/markets">
      <Crumbs trail={[["Market pathways", "/markets"], [pathway.title]]} />

      <header className="jx-head mk-head">
        <KindMark icon="globe" tone="blue" />
        <div className="jx-head-t">
          <div className="jx-tags">
            <span className="chip chip-blue">
              {pathway.city ? `${pathway.city}, ` : ""}
              {pathway.country}
            </span>
            {pathway.industry ? <span className="chip">{pathway.industry}</span> : null}
            {pathway.tier === "paid" ? <span className="chip chip-sun">Village Membership</span> : null}
            {stepList.length ? <span className="chip">{stepList.length} steps</span> : null}
          </div>
          <h1>{pathway.title}</h1>
          {pathway.summary ? <p>{pathway.summary}</p> : null}
          {follow && stepList.length ? (
            <div className="mk-progress" aria-label={`${doneCount} of ${stepList.length} steps done`}>
              <div>
                <i style={{ width: `${pct}%` }} />
              </div>
              <span>
                {doneCount} of {stepList.length} steps done
              </span>
            </div>
          ) : null}
        </div>
      </header>

      <section className="sec">
        <div className="gside">
          <div className="stack">
            {pathway.body ? (
              <section className="evx-about">
                <h2>Before you start</h2>
                <p>{pathway.body}</p>
              </section>
            ) : null}

            {locked ? (
              <div className="panel panel-wash">
                <h3>The steps are part of Village Membership</h3>
                <p className="muted small" style={{ marginTop: 8 }}>
                  What a pathway is worth is the detail: the order, the costs,
                  the things people get wrong. That comes with paid membership.
                </p>
                <Link className="btn btn-ghost" href="/upgrade">
                  See Village Membership
                </Link>
              </div>
            ) : stepList.length === 0 ? (
              <Empty line="The steps are still being written." />
            ) : (
              <ol className="mk-steps">
                {stepList.map((step) => {
                  const done = doneIds.has(step.id);
                  return (
                    <li key={step.id} className={done ? "is-done" : ""}>
                      <span className="mk-num" aria-hidden="true">
                        {done ? <Ic name="check" /> : step.position}
                      </span>
                      <div className="mk-step">
                        <div className="mk-step-top">
                          <h3>{step.title}</h3>
                          {done ? <span className="chip chip-mint">Done</span> : null}
                        </div>
                        {step.body ? <p className="mk-body">{step.body}</p> : null}
                        <div className="mk-pills">
                          <span>
                            <Ic name="tag" /> {step.typical_cost || "Cost varies"}
                          </span>
                          <span>
                            <Ic name="clock" /> {step.typical_time || "Time varies"}
                          </span>
                        </div>
                        {step.watch_out ? (
                          <div className="mk-watch">
                            <Ic name="info" />
                            <span>
                              <b>What people get wrong.</b> {step.watch_out}
                            </span>
                          </div>
                        ) : null}
                        {step.link || follow ? (
                          <div className="mk-do">
                            {step.link ? (
                              <a className="btn btn-ghost" href={step.link} target="_blank" rel="noreferrer">
                                <Ic name="external" />
                                Open the link
                              </a>
                            ) : null}
                            {follow ? <StepDone stepId={step.id} slug={slug} done={done} /> : null}
                          </div>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
            <div className="stack">
              {!locked && !follow ? (
                <div className="panel">
                  <FollowForm
                    pathwayId={pathway.id}
                    slug={slug}
                    country={pathway.country}
                  />
                </div>
              ) : null}

              <div className="panel">
                <h3>Members who know {pathway.country}</h3>
                {(knowers ?? []).length === 0 ? (
                  <p className="muted small" style={{ marginTop: 8 }}>
                    Nobody has listed it yet. Ask in Market Exploration and
                    someone usually turns up.
                  </p>
                ) : (
                  <div className="divide" style={{ marginTop: 12 }}>
                    {(knowers ?? []).map((person) => (
                      <Link
                        className="li linkrow"
                        key={person.id}
                        href={`/members/${person.id}`}
                      >
                        <div>
                          <b>{person.full_name}</b>
                          <div className="muted small">{person.headline}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {(sellers ?? []).length ? (
                <div className="panel">
                  <h3>Members already selling there</h3>
                  <div className="divide" style={{ marginTop: 12 }}>
                    {(sellers ?? []).map((business) => (
                      <Link
                        className="li linkrow"
                        key={business.id}
                        href={`/businesses/${business.slug}`}
                      >
                        <div>
                          <b>{business.name}</b>
                          <div className="muted small">{business.tagline}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="panel panel-wash">
                <h3>Open questions about {pathway.country}</h3>
                {(questions ?? []).length === 0 ? (
                  <p className="muted small" style={{ marginTop: 8 }}>
                    None at the moment.
                  </p>
                ) : (
                  <div className="divide" style={{ marginTop: 12 }}>
                    {(questions ?? []).map((question) => (
                      <Link
                        className="li linkrow"
                        key={question.id}
                        href={`/market-exploration/${question.id}`}
                      >
                        <div>
                          <b>{question.title}</b>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
                <Link className="btn btn-ghost" href="/market-exploration/new">
                  Ask your own
                </Link>
              </div>
            </div>
          </div>
        </section>
      </WorkspaceShell>
  );
}