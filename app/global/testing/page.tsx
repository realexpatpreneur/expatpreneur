import Link from "next/link";
import { AddPanel } from "@/components/edit-row";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { timeAgo } from "@/lib/member";
import { readableDate } from "@/lib/labels";
import {
  TASK_COLUMNS,
  RUN_COLUMNS,
  RESULT_WORD,
  stage,
  groupTasks,
  LEVEL_ABOUT,
  rolesOf,
  levelsFor,
  type TestTask,
  type TestRun,
} from "@/lib/testing";
import { TaskForm, AddTesterForm, WalkthroughForm } from "./forms";
import { removeWalkthrough } from "./actions";
import { walkthroughsByLevel } from "@/lib/walkthroughs";
import { WalkthroughVideos } from "@/components/walkthrough-videos";
import { EndRole } from "../forms";

export const metadata = { title: "Testing, the Global team" };

// The Global team's side of the tester program: every report to judge,
// the tasks, and the testers.
export default async function GlobalTestingPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string; review?: string }>;
}) {
  const { show = "reports", review = "waiting" } = await searchParams;
  const supabase = await createClient();

  // Who holds the Tester role, read with the service connection, with
  // everybody who could become one.
  const service = createAdminClient();
  const [{ data: tasks }, { data: runs }, { data: roleRows }, { data: people }, walkthroughs] = await Promise.all([
    supabase.from("test_tasks").select(TASK_COLUMNS).order("created_at", { ascending: false }),
    supabase.from("test_runs").select(RUN_COLUMNS).order("submitted_at", { ascending: false, nullsFirst: false }),
    service.from("member_roles").select("id, profile_id, starts_on").eq("role", "tester").is("ended_at", null),
    service
      .from("profiles")
      .select("id, full_name, avatar_url, headline")
      .in("status", ["active", "onboarding"])
      .order("full_name")
      .limit(500),
    walkthroughsByLevel(supabase),
  ]);

  const all = (tasks ?? []) as TestTask[];
  const reports = (runs ?? []) as TestRun[];
  const who = (id: string) => (people ?? []).find((p) => p.id === id);
  const testers = (roleRows ?? [])
    .map((r) => ({ role: r, person: who(r.profile_id as string) }))
    .filter((t) => t.person);
  const testerIds = new Set(testers.map((t) => t.person!.id));
  // What each tester tests, from the roles they hold.
  const roles = await rolesOf([...testerIds]);
  const testsOf = (id: string) => levelsFor(roles.get(id) ?? []);
  const taskOf = (id: string) => all.find((t) => t.id === id);
  const groups = groupTasks(all, (t) => t);

  const counts = {
    waiting: reports.filter((r) => stage(r).key === "waiting").length,
    more: reports.filter((r) => stage(r).key === "more").length,
    accepted: reports.filter((r) => stage(r).key === "accepted").length,
    doing: reports.filter((r) => stage(r).key === "doing").length,
  };
  const filterKey = ({ waiting: "waiting", needs_more: "more", accepted: "accepted", doing: "doing" } as Record<string, string>)[review];
  const listed = reports.filter((r) => (review === "all" ? true : stage(r).key === filterKey));

  const tabs: [string, string, number][] = [
    ["reports", "Reports", counts.waiting],
    ["tasks", "Tasks", all.filter((t) => t.status === "open").length],
    ["testers", "Testers", testers.length],
  ];

  return (
    <main className="wrap">
      <section className="tt-hero tg-hero">
        <div>
          <span className="tt-kicker">
            <Ic name="check" />
            The tester program
          </span>
          <h1>Testing</h1>
          <p>
            Write tasks, choose who tests them, and judge each report. Testers
            work at /testing and only ever see their own reports.
          </p>
        </div>
        <div className="tt-stats">
          <span>
            <b>{counts.waiting}</b>
            to review
          </span>
          <span>
            <b>{counts.doing}</b>
            in progress
          </span>
          <span>
            <b>{counts.accepted}</b>
            accepted
          </span>
          <span>
            <b>{testers.length}</b>
            {testers.length === 1 ? "tester" : "testers"}
          </span>
        </div>
      </section>

      <div className="tabs tg-tabs">
        {tabs.map(([key, label, n]) => (
          <Link key={key} className={`chip ${show === key ? "chip-mint" : ""}`} href={`/global/testing?show=${key}`}>
            {label}
            {n ? <em className="fy-n">{n}</em> : null}
          </Link>
        ))}
      </div>

      {show === "reports" ? (
        <section className="tg-sec">
          <div className="filters">
            {(
              [
                ["waiting", `To review (${counts.waiting})`],
                ["needs_more", `Asked for more (${counts.more})`],
                ["doing", `In progress (${counts.doing})`],
                ["accepted", `Accepted (${counts.accepted})`],
                ["all", "All"],
              ] as const
            ).map(([key, label]) => (
              <Link key={key} className={`fchip ${review === key ? "on" : ""}`} href={`/global/testing?show=reports&review=${key}`}>
                {label}
              </Link>
            ))}
          </div>
          {listed.length === 0 ? (
            <p className="tt-none">Nothing here.</p>
          ) : (
            <div className="tg-rows">
              {listed.map((r) => {
                const p = who(r.tester_id);
                const t = taskOf(r.task_id);
                const s = stage(r);
                return (
                  <Link className="tg-row" key={r.id} href={`/global/testing/runs/${r.id}`}>
                    <Av name={p?.full_name ?? "A tester"} src={p?.avatar_url ?? null} />
                    <span className="tg-row-t">
                      <b>{t?.title ?? "A task"}</b>
                      <small>
                        {[p?.full_name, t?.area, r.submitted_at ? `sent ${timeAgo(r.submitted_at)}` : `taken ${timeAgo(r.taken_at)}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    {r.result ? <i className={`tg-res ${r.result}`}>{RESULT_WORD[r.result]}</i> : null}
                    {r.screenshots.length ? (
                      <i className="tg-shots">
                        <Ic name="image" />
                        {r.screenshots.length}
                      </i>
                    ) : null}
                    <i className={`tt-stage ${s.key}`}>{s.word}</i>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {show === "tasks" ? (
        <section className="tg-sec">
          <div className="tg-adds">
            <AddPanel label="New task">
              <div className="panel">
                <TaskForm testers={testers.map((t) => ({ id: t.person!.id, full_name: t.person!.full_name, tests: testsOf(t.person!.id) }))} />
              </div>
            </AddPanel>
            <AddPanel label="Pin a walkthrough video">
              <div className="panel">
                <WalkthroughForm />
              </div>
            </AddPanel>
          </div>
          {all.length === 0 ? (
            <p className="tt-none">No tasks yet. Write the first one with New task.</p>
          ) : (
            <>
              <nav className="tq-jump" aria-label="Jump to a group">
                {groups.map((g) => (
                  <a key={g.level} href={`#level-${g.level.replace(/\s+/g, "-").toLowerCase()}`}>
                    <b>{g.level}</b>
                    <small>
                      {g.tasks.length} {g.tasks.length === 1 ? "task" : "tasks"}, {g.tasks.filter((t) => reports.some((r) => r.task_id === t.id && r.submitted_at)).length} with reports
                    </small>
                  </a>
                ))}
              </nav>
              {groups.map((g) => (
                <details className="tq-group" key={g.level} id={`level-${g.level.replace(/\s+/g, "-").toLowerCase()}`} open>
                  <summary>
                    <span className="tq-head">
                      <b>{g.level}</b>
                      <small>{LEVEL_ABOUT[g.level] ?? ""}</small>
                    </span>
                    <span className="tq-prog">
                      <small>
                        {g.tasks.length} {g.tasks.length === 1 ? "task" : "tasks"}
                      </small>
                    </span>
                  </summary>
                  <WalkthroughVideos
                    videos={walkthroughs.get(g.level)}
                    extra={(v) => (
                      <form action={removeWalkthrough}>
                        <input type="hidden" name="id" value={v.id} />
                        <button className="btn btn-ghost btn-sm">Take it down</button>
                      </form>
                    )}
                  />
                  {g.kinds.map((k) => (
                    <section className="tq-kind" key={k.kind}>
                      <h3>{k.kind}</h3>
                      <div className="tg-rows">
                        {k.tasks.map((t) => {
                          const mine = reports.filter((r) => r.task_id === t.id);
                          const passed = mine.filter((r) => r.result === "passed" && r.submitted_at).length;
                          const failed = mine.filter((r) => r.result && r.result !== "passed" && r.submitted_at).length;
                          return (
                            <Link className="tg-row" key={t.id} href={`/global/testing/tasks/${t.id}`}>
                              <span className={`tg-dot ${t.status}`} aria-hidden />
                              <span className="tg-row-t">
                                <b>{t.title}</b>
                                <small>
                                  {[
                                    t.status === "open" ? "Open" : t.status === "draft" ? "Draft" : "Closed",
                                    t.for_everyone ? "every tester" : "chosen testers",
                                    t.due_on ? `by ${readableDate(t.due_on)}` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </small>
                              </span>
                              <i className="tg-count">{mine.length} taken</i>
                              {passed ? <i className="tg-res passed">{passed} passed</i> : null}
                              {failed ? <i className="tg-res failed">{failed} not passed</i> : null}
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </details>
              ))}
            </>
          )}
        </section>
      ) : null}

      {show === "testers" ? (
        <section className="tg-sec tg-testers">
          <div className="panel">
            <AddTesterForm people={(people ?? []).filter((p) => !testerIds.has(p.id))} />
            <p className="muted small" style={{ marginTop: 10 }}>
              Any member can be a tester, whatever else they do. You can also give the role from their page in Members and roles.
              Every tester tests Visitor and Member tasks. Beyond that, what a tester sees follows their other roles: the Global team
              tests everything, a Local Admin also tests Local Admin and Educator tasks, an Educator also tests Educator tasks, and a
              Pod or Group lead also tests Pods and Groups tasks. A task given to chosen testers reaches them whatever they test.
            </p>
          </div>
          {testers.length === 0 ? (
            <p className="tt-none">Nobody is a tester yet.</p>
          ) : (
            <div className="tg-rows">
              {testers.map(({ role, person }) => {
                const mine = reports.filter((r) => r.tester_id === person!.id);
                const sent = mine.filter((r) => r.submitted_at).length;
                const ok = mine.filter((r) => r.review === "accepted").length;
                return (
                  <div className="tg-row" key={role.id as string}>
                    <Av name={person!.full_name} src={person!.avatar_url ?? null} />
                    <span className="tg-row-t">
                      <Link href={`/global/members/${person!.id}`}>
                        <b>{person!.full_name}</b>
                      </Link>
                      <small>
                        {[
                          `Tests ${testsOf(person!.id).join(", ")}`,
                          person!.headline,
                          role.starts_on ? `tester since ${readableDate(role.starts_on as string)}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    <i className="tg-count">{mine.length} taken</i>
                    <i className="tg-count">{sent} sent</i>
                    <i className="tg-res passed">{ok} accepted</i>
                    <EndRole roleId={role.id as string} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}
