import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Crumbs } from "@/components/crumbs";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireMember, currentRoles, timeAgo } from "@/lib/member";
import { readableDate } from "@/lib/labels";
import {
  TASK_COLUMNS,
  RUN_COLUMNS,
  RESULT_WORD,
  PRIORITY_WORD,
  stage,
  shotLinks,
  type TestTask,
  type TestRun,
} from "@/lib/testing";
import { takeTask, giveBack } from "../actions";
import { ReportForm } from "../forms";
import { TaskText } from "@/components/task-text";

export const metadata = { title: "A test task, ExpatPreneurs Global" };

// One task, as a tester sees it: what to do and what should happen, then
// their own report on it.
export default async function TestTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const member = await requireMember(`/testing/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const roles = await currentRoles();
  if (!roles.includes("tester")) notFound();
  const supabase = await createClient();

  const [{ data: taskRow }, { data: runRow }] = await Promise.all([
    supabase.from("test_tasks").select(TASK_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("test_runs").select(RUN_COLUMNS).eq("task_id", id).eq("tester_id", member.id).maybeSingle(),
  ]);
  if (!taskRow) notFound();
  const task = taskRow as TestTask;
  const run = (runRow as TestRun | null) ?? null;
  const s = stage(run);
  const links = run ? await shotLinks(supabase, run.screenshots) : {};
  const locked = run?.review === "accepted";

  return (
    <WorkspaceShell kind="member" nav="/testing">
      <Crumbs trail={[["Testing", "/testing"], [task.title]]} />

      <section className="tk-head">
        <div className="tk-tags">
          {task.area ? <i className="tt-area">{task.area}</i> : null}
          <i className={`tt-pri ${task.priority}`}>{PRIORITY_WORD[task.priority]}</i>
          <i className={`tt-stage ${s.key}`}>{s.word}</i>
          {task.due_on ? <i className="tt-area">By {readableDate(task.due_on)}</i> : null}
        </div>
        <h1>{task.title}</h1>
      </section>

      <div className="tk-flow">
        <div className="tk-main">
          {run?.review === "needs_more" ? (
            <div className="tk-review more">
              <Ic name="info" />
              <div>
                <b>The Global team asked for more</b>
                {run.review_note ? <p>{run.review_note}</p> : null}
              </div>
            </div>
          ) : null}
          {run?.review === "accepted" ? (
            <div className="tk-review ok">
              <Ic name="check" />
              <div>
                <b>Accepted{run.reviewed_at ? ` ${timeAgo(run.reviewed_at)}` : ""}</b>
                {run.review_note ? <p>{run.review_note}</p> : <p>Thank you. Nothing more is needed on this one.</p>}
              </div>
            </div>
          ) : null}

          <section className="tk-card tk-task">
            <div className="tk-task-head">
              <h2>The task</h2>
              {task.start_path ? (
                <Link className="btn btn-ghost btn-sm tk-start" href={task.start_path} target="_blank">
                  Open the start page
                  <Ic name="external" />
                </Link>
              ) : null}
            </div>
            <TaskText text={task.instructions} />
            {task.expected ? (
              <div className="tk-expect">
                <h3>What should happen</h3>
                <p>{task.expected}</p>
              </div>
            ) : null}
          </section>

          {!run ? (
            task.status === "open" ? (
              <div className="tk-take">
                <div>
                  <b>Ready to try it?</b>
                  <p>Taking it adds it to your list. You can give it back until you send a report.</p>
                </div>
                <form action={takeTask}>
                  <input type="hidden" name="task_id" value={task.id} />
                  <button className="btn btn-primary" type="submit">
                    Take this task
                  </button>
                </form>
              </div>
            ) : (
              <p className="tt-none">This task is closed.</p>
            )
          ) : locked ? (
            <section className="tk-card">
              <h2>Your report</h2>
              <dl className="tk-dl">
                <div>
                  <dt>Result</dt>
                  <dd>{run.result ? RESULT_WORD[run.result] : "Not given"}</dd>
                </div>
                <div>
                  <dt>What happened</dt>
                  <dd>{run.notes}</dd>
                </div>
                {run.steps ? (
                  <div>
                    <dt>Steps</dt>
                    <dd>{run.steps}</dd>
                  </div>
                ) : null}
                {run.device ? (
                  <div>
                    <dt>Device</dt>
                    <dd>{run.device}</dd>
                  </div>
                ) : null}
              </dl>
              {run.screenshots.length ? (
                <div className="tk-shots">
                  {run.screenshots.map((p, i) =>
                    links[p] ? (
                      <a key={p} href={links[p]} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={links[p]} alt={`Screenshot ${i + 1}`} />
                      </a>
                    ) : null
                  )}
                </div>
              ) : null}
            </section>
          ) : (
            <section className="tk-card">
              <h2>Your report</h2>
              <ReportForm
                runId={run.id}
                folder={run.id}
                submitted={Boolean(run.submitted_at)}
                initial={{ result: run.result, notes: run.notes, steps: run.steps, device: run.device }}
                shots={run.screenshots.filter((p) => links[p]).map((p) => ({ path: p, url: links[p] }))}
              />
              {!run.submitted_at ? (
                <form action={giveBack} className="tk-giveback">
                  <input type="hidden" name="run_id" value={run.id} />
                  <input type="hidden" name="task_id" value={task.id} />
                  <button className="btn btn-ghost btn-sm" type="submit">
                    Give this task back
                  </button>
                </form>
              ) : null}
            </section>
          )}
        </div>

      </div>
    </WorkspaceShell>
  );
}
