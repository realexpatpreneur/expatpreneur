import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/crumbs";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { timeAgo } from "@/lib/member";
import { TASK_COLUMNS, RUN_COLUMNS, RESULT_WORD, stage, shotLinks, type TestTask, type TestRun } from "@/lib/testing";
import { ReviewForm } from "../../forms";
import { TaskText } from "@/components/task-text";

export const metadata = { title: "A test report, the Global team" };

// One report, with everything the tester sent, and the decision on it.
export default async function TestRunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();

  const { data: runRow } = await supabase
    .from("test_runs")
    .select(`${RUN_COLUMNS}, reviewed_by`)
    .eq("id", id)
    .maybeSingle();
  if (!runRow) notFound();
  const run = runRow as TestRun & { reviewed_by: string | null };

  const [{ data: taskRow }, { data: tester }, { data: reviewerName }, links] = await Promise.all([
    supabase.from("test_tasks").select(TASK_COLUMNS).eq("id", run.task_id).maybeSingle(),
    createAdminClient().from("profiles").select("id, full_name, avatar_url, headline").eq("id", run.tester_id).maybeSingle(),
    run.reviewed_by
      ? createAdminClient().from("profiles").select("full_name").eq("id", run.reviewed_by).maybeSingle()
      : Promise.resolve({ data: null as { full_name: string } | null }),
    shotLinks(supabase, run.screenshots),
  ]);
  const task = taskRow as TestTask | null;
  const s = stage(run);

  return (
    <main className="wrap">
      <Crumbs trail={[["Testing", "/global/testing"], [task?.title ?? "A report"]]} />

      <section className="tk-head">
        <div className="tk-tags">
          {task?.area ? <i className="tt-area">{task.area}</i> : null}
          {run.result ? <i className={`tg-res ${run.result}`}>{RESULT_WORD[run.result]}</i> : null}
          <i className={`tt-stage ${s.key}`}>{s.word}</i>
        </div>
        <h1>{task?.title ?? "A test task"}</h1>
        <Link className="tg-who" href={`/global/members/${run.tester_id}`}>
          <Av name={tester?.full_name ?? "A tester"} src={tester?.avatar_url ?? null} />
          <span>
            <b>{tester?.full_name ?? "A tester"}</b>
            <small>
              {run.submitted_at ? `Sent ${timeAgo(run.submitted_at)}` : `Taken ${timeAgo(run.taken_at)}, not sent yet`}
            </small>
          </span>
        </Link>
      </section>

      <div className="tk-grid">
        <div className="tk-main">
          <section className="tk-card">
            <h2>The report</h2>
            {run.submitted_at || run.notes ? (
              <dl className="tk-dl">
                <div>
                  <dt>Result</dt>
                  <dd>{run.result ? RESULT_WORD[run.result] : "Not chosen"}</dd>
                </div>
                <div>
                  <dt>What happened</dt>
                  <dd>{run.notes || "Nothing written"}</dd>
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
            ) : (
              <p className="tt-none">The tester has taken this task but has not written anything yet.</p>
            )}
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
        </div>

        <aside className="tk-side">
          <section className="tk-card">
            <h2>Your decision</h2>
            {run.reviewed_at ? (
              <div className={`tk-review ${run.review === "accepted" ? "ok" : "more"}`}>
                <Ic name={run.review === "accepted" ? "check" : "info"} />
                <div>
                  <b>
                    {run.review === "accepted" ? "Accepted" : "Asked for more"}
                    {reviewerName?.full_name ? ` by ${reviewerName.full_name}` : ""}, {timeAgo(run.reviewed_at)}
                  </b>
                  {run.review_note ? <p>{run.review_note}</p> : null}
                </div>
              </div>
            ) : null}
            {run.submitted_at ? (
              <ReviewForm runId={run.id} current={run.review} />
            ) : (
              <p className="tt-none">You can decide once it is sent.</p>
            )}
          </section>

          {task ? (
            <details className="tk-card tk-edit">
              <summary>
                <h2>The task</h2>
                <span>What the tester was asked to do</span>
              </summary>
              <TaskText text={task.instructions} compact />
              {task.expected ? (
                <div className="tk-expect">
                  <h3>What should happen</h3>
                  <p>{task.expected}</p>
                </div>
              ) : null}
              <Link className="btn btn-ghost tk-start" href={`/global/testing/tasks/${task.id}`}>
                Edit the task
              </Link>
            </details>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
