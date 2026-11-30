import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/crumbs";
import { Av } from "@/components/bits";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { timeAgo } from "@/lib/member";
import { TASK_COLUMNS, RUN_COLUMNS, RESULT_WORD, stage, testerIds, type TestTask, type TestRun } from "@/lib/testing";
import { TaskForm } from "../../forms";
import { TaskText } from "@/components/task-text";

export const metadata = { title: "A test task, the Global team" };

// One task: change it, choose who it is for, and see every report on it.
export default async function TestTaskEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { id } = await params;
  const { done } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();

  const [{ data: taskRow }, { data: runs }, { data: chosen }, ids] = await Promise.all([
    supabase.from("test_tasks").select(TASK_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("test_runs").select(RUN_COLUMNS).eq("task_id", id).order("submitted_at", { ascending: false, nullsFirst: false }),
    supabase.from("test_task_testers").select("profile_id").eq("task_id", id),
    testerIds(),
  ]);
  if (!taskRow) notFound();
  const task = taskRow as TestTask;
  const reports = (runs ?? []) as TestRun[];

  const everyone = [...new Set([...ids, ...reports.map((r) => r.tester_id)])];
  const { data: people } = everyone.length
    ? await createAdminClient().from("profiles").select("id, full_name, avatar_url").in("id", everyone).order("full_name")
    : { data: [] as { id: string; full_name: string; avatar_url: string | null }[] };
  const who = (pid: string) => (people ?? []).find((p) => p.id === pid);

  return (
    <main className="wrap">
      <Crumbs trail={[["Testing", "/global/testing?show=tasks"], [task.title]]} />
      <section className="tk-head">
        <h1>{task.title}</h1>
      </section>
      {done ? <div className="flag ok" style={{ marginBottom: 16 }}>Created. Testers it is for have been told.</div> : null}

      <div className="tk-grid">
        <div className="tk-main">
          <section className="tk-card tk-task">
            <div className="tk-task-head">
              <h2>How testers see it</h2>
              <span className="tt-area">{task.area ?? "No area"}</span>
            </div>
            <TaskText text={task.instructions} />
            {task.expected ? (
              <div className="tk-expect">
                <h3>What should happen</h3>
                <p>{task.expected}</p>
              </div>
            ) : null}
          </section>

          <details className="tk-card tk-edit">
            <summary>
              <h2>Edit the task</h2>
              <span>Title, steps, start page, priority, status and who it is for</span>
            </summary>
            <TaskForm
              task={task}
              testers={(people ?? []).filter((p) => ids.includes(p.id)).map((p) => ({ id: p.id, full_name: p.full_name }))}
              chosen={(chosen ?? []).map((c) => c.profile_id as string)}
            />
          </details>
        </div>
        <aside className="tk-side">
          <section className="tk-card">
            <h2>Reports on it</h2>
            {reports.length === 0 ? (
              <p className="tt-none">Nobody has taken it yet.</p>
            ) : (
              <div className="tg-rows tg-rows-tight">
                {reports.map((r) => {
                  const p = who(r.tester_id);
                  const s = stage(r);
                  return (
                    <Link className="tg-row" key={r.id} href={`/global/testing/runs/${r.id}`}>
                      <Av name={p?.full_name ?? "A tester"} src={p?.avatar_url ?? null} />
                      <span className="tg-row-t">
                        <b>{p?.full_name ?? "A tester"}</b>
                        <small>
                          {[r.result ? RESULT_WORD[r.result] : null, r.submitted_at ? `sent ${timeAgo(r.submitted_at)}` : "not sent yet"]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </span>
                      <i className={`tt-stage ${s.key}`}>{s.word}</i>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
