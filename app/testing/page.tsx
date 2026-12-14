import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireMember, currentRoles, timeAgo } from "@/lib/member";
import { readableDate } from "@/lib/labels";
import { walkthroughsByLevel } from "@/lib/walkthroughs";
import { WalkthroughVideos } from "@/components/walkthrough-videos";
import {
  TASK_COLUMNS,
  RUN_COLUMNS,
  RESULT_WORD,
  PRIORITY_WORD,
  stage,
  groupTasks,
  LEVEL_ABOUT,
  levelsFor,
  type TestTask,
  type TestRun,
} from "@/lib/testing";

export const metadata = { title: "Testing, ExpatPreneurs Global" };

// A tester's own page: what there is to take, what they are working on,
// and how each report they sent was judged. The access rules mean a
// tester only ever sees their own reports here.
export default async function TestingPage() {
  const member = await requireMember("/testing");
  const roles = await currentRoles();
  const supabase = await createClient();

  if (!roles.includes("tester")) {
    return (
      <WorkspaceShell kind="member" nav="/testing">
        <div className="tt-empty">
          <span className="tt-empty-ic">
            <Ic name="check" />
          </span>
          <h1>Testing is for testers</h1>
          <p>
            This page opens once the Global team makes you a tester. Ask them if
            you would like to help test the platform.
          </p>
          {roles.includes("global_admin") ? (
            <Link className="btn btn-primary" href="/global/testing">
              Open Testing in the Global workspace
            </Link>
          ) : null}
        </div>
      </WorkspaceShell>
    );
  }

  const [{ data: tasks }, { data: runs }, walkthroughs] = await Promise.all([
    supabase.from("test_tasks").select(TASK_COLUMNS).order("created_at", { ascending: false }),
    supabase.from("test_runs").select(RUN_COLUMNS).eq("tester_id", member.id),
    walkthroughsByLevel(supabase),
  ]);

  const all = (tasks ?? []) as TestTask[];
  const mine = (runs ?? []) as TestRun[];
  const runFor = (taskId: string) => mine.find((r) => r.task_id === taskId) ?? null;
  const rank = { high: 0, normal: 1, low: 2 } as const;

  const toTake = all
    .filter((t) => t.status === "open" && !runFor(t.id))
    .sort((a, b) => rank[a.priority] - rank[b.priority] || (a.due_on ?? "9").localeCompare(b.due_on ?? "9"));
  const needsMore = mine.filter((r) => stage(r).key === "more");
  const doing = mine.filter((r) => stage(r).key === "doing");
  const sent = mine
    .filter((r) => ["waiting", "accepted"].includes(stage(r).key))
    .sort((a, b) => (b.submitted_at ?? "").localeCompare(a.submitted_at ?? ""));
  const accepted = mine.filter((r) => r.review === "accepted").length;
  const taskOf = (id: string) => all.find((t) => t.id === id);
  // Every task the tester can see or has worked on, in groups. Tasks the
  // team has asked more on sit at the top as well.
  const shown = all.filter((t) => t.status === "open" || runFor(t.id));
  const groups = groupTasks(shown, (t) => t);
  // The levels this tester tests, from their other roles (0109).
  const levels = levelsFor(roles);
  const levelWords = levels.length > 1 ? `${levels.slice(0, -1).join(", ")} and ${levels[levels.length - 1]}` : levels[0];

  const card = (task: TestTask, run: TestRun | null, withArea = true) => {
    const s = stage(run);
    return (
      <Link className="tt-card" href={`/testing/${task.id}`} key={task.id}>
        <span className="tt-card-top">
          {withArea && task.area ? <i className="tt-area">{task.area}</i> : null}
          {task.priority !== "normal" ? <i className={`tt-pri ${task.priority}`}>{PRIORITY_WORD[task.priority]}</i> : null}
          <i className={`tt-stage ${s.key}`}>{s.word}</i>
        </span>
        <b>{task.title}</b>
        <small>
          {run?.submitted_at
            ? `${run.result ? `${RESULT_WORD[run.result]}. ` : ""}Sent ${timeAgo(run.submitted_at)}`
            : run
              ? `Taken ${timeAgo(run.taken_at)}`
              : task.due_on
                ? `By ${readableDate(task.due_on)}`
                : "No date set"}
        </small>
        <span className="tt-go">
          {run ? (s.key === "doing" || s.key === "more" ? "Carry on" : "See your report") : "Read the task"}
          <Ic name="arrowr" />
        </span>
      </Link>
    );
  };

  return (
    <WorkspaceShell kind="member" nav="/testing">
      <section className="tt-hero">
        <div>
          <span className="tt-kicker">
            <Ic name="check" />
            Tester
          </span>
          <h1>Testing</h1>
          <p>
            Take a task, try it as a member would, and report what happened in
            words and screenshots. Only you and the Global team see your reports.
            {roles.includes("global_admin")
              ? " You see the tasks for every part of the platform."
              : ` You see the tasks for ${levelWords}, and any the Global team gives you.`}
          </p>
        </div>
        <div className="tt-stats">
          <span>
            <b>{toTake.length}</b>
            to take
          </span>
          <span>
            <b>{doing.length + needsMore.length}</b>
            in progress
          </span>
          <span>
            <b>{sent.length - accepted}</b>
            waiting
          </span>
          <span>
            <b>{accepted}</b>
            accepted
          </span>
        </div>
      </section>

      {needsMore.length ? (
        <section className="tt-sec">
          <h2>Asked for more</h2>
          <div className="tt-grid">
            {needsMore.map((r) => {
              const t = taskOf(r.task_id);
              return t ? card(t, r) : null;
            })}
          </div>
        </section>
      ) : null}

      {groups.length ? (
        <nav className="tq-jump" aria-label="Jump to a group">
          {groups.map((g) => {
            const done = g.tasks.filter((t) => runFor(t.id)?.submitted_at).length;
            return (
              <a key={g.level} href={`#level-${g.level.replace(/\s+/g, "-").toLowerCase()}`}>
                <b>{g.level}</b>
                <small>
                  {done} of {g.tasks.length} sent
                </small>
              </a>
            );
          })}
        </nav>
      ) : (
        <p className="tt-none">Nothing to take yet. New tasks show up here, and you get a notification.</p>
      )}

      {groups.map((g) => {
        const done = g.tasks.filter((t) => runFor(t.id)?.submitted_at).length;
        const left = g.tasks.filter((t) => !runFor(t.id)).length;
        return (
          <details className="tq-group" key={g.level} id={`level-${g.level.replace(/\s+/g, "-").toLowerCase()}`} open={left > 0}>
            <summary>
              <span className="tq-head">
                <b>{g.level}</b>
                <small>{LEVEL_ABOUT[g.level] ?? ""}</small>
              </span>
              <span className="tq-prog">
                <small>
                  {left ? `${left} to take, ` : ""}
                  {done} of {g.tasks.length} sent
                </small>
                <span className="tq-bar" aria-hidden="true">
                  <i style={{ width: `${Math.round((done / g.tasks.length) * 100)}%` }} />
                </span>
              </span>
            </summary>
            <WalkthroughVideos videos={walkthroughs.get(g.level)} />
            {g.kinds.map((k) => (
              <section className="tq-kind" key={k.kind}>
                <h3>{k.kind}</h3>
                <div className="tt-grid">{k.tasks.map((t) => card(t, runFor(t.id), false))}</div>
              </section>
            ))}
          </details>
        );
      })}
    </WorkspaceShell>
  );
}
