import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";
import { LEVELS, KINDS, levelsFor } from "@/lib/testing-levels";

export { LEVELS, KINDS, LEVEL_ABOUT, levelsFor } from "@/lib/testing-levels";

// Shared pieces of the tester program (0105).

export type TestTask = {
  id: string;
  title: string;
  area: string | null;
  instructions: string;
  expected: string | null;
  start_path: string | null;
  priority: "low" | "normal" | "high";
  status: "draft" | "open" | "closed";
  for_everyone: boolean;
  due_on: string | null;
  created_at: string;
};

export type TestRun = {
  id: string;
  task_id: string;
  tester_id: string;
  result: "passed" | "failed" | "blocked" | null;
  notes: string | null;
  steps: string | null;
  device: string | null;
  screenshots: string[];
  taken_at: string;
  submitted_at: string | null;
  review: "waiting" | "accepted" | "needs_more";
  review_note: string | null;
  reviewed_at: string | null;
};

export const TASK_COLUMNS =
  "id, title, area, instructions, expected, start_path, priority, status, for_everyone, due_on, created_at";
export const RUN_COLUMNS =
  "id, task_id, tester_id, result, notes, steps, device, screenshots, taken_at, submitted_at, review, review_note, reviewed_at";

export const RESULT_WORD: Record<string, string> = {
  passed: "Passed",
  failed: "Failed",
  blocked: "Blocked",
};

export const PRIORITY_WORD: Record<string, string> = {
  high: "High priority",
  normal: "Normal",
  low: "Low priority",
};

// Where a run stands, in one word or two, for the tester and the team alike.
export function stage(run: Pick<TestRun, "submitted_at" | "review"> | null | undefined) {
  if (!run) return { key: "open", word: "To take" };
  if (!run.submitted_at) return { key: "doing", word: "In progress" };
  if (run.review === "accepted") return { key: "accepted", word: "Accepted" };
  if (run.review === "needs_more") return { key: "more", word: "Needs more" };
  return { key: "waiting", word: "Waiting for review" };
}

// Screenshots live in a private bucket, so a page hands out short-lived
// links. The access rules decide whose: a tester gets their own, the
// Global team gets every one.
export async function shotLinks(supabase: SupabaseClient, paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return {} as Record<string, string>;
  const { data } = await supabase.storage.from("tests").createSignedUrls(unique, 60 * 60);
  const out: Record<string, string> = {};
  for (const row of data ?? []) {
    if (row.path && row.signedUrl) out[row.path] = row.signedUrl;
  }
  return out;
}

// Who holds a role right now, read with the service connection because a
// member cannot read other members' roles.
async function holders(role: string) {
  const { data } = await createAdminClient()
    .from("member_roles")
    .select("profile_id")
    .eq("role", role)
    .is("ended_at", null);
  return [...new Set((data ?? []).map((r) => r.profile_id as string))];
}

export const testerIds = () => holders("tester");

// The roles each of these people holds right now.
export async function rolesOf(ids: string[]) {
  const out = new Map<string, string[]>();
  if (!ids.length) return out;
  const { data } = await createAdminClient()
    .from("member_roles")
    .select("profile_id, role")
    .in("profile_id", ids)
    .is("ended_at", null);
  for (const r of data ?? []) {
    const id = r.profile_id as string;
    out.set(id, [...(out.get(id) ?? []), String(r.role)]);
  }
  return out;
}

// A new task reaches the testers it is for: the ones chosen for it, or,
// for a task open to every tester, the testers whose roles cover its
// level (the same rule the database keeps in 0109).
export async function tellTestersAbout(task: { id: string; title: string; for_everyone: boolean; area?: string | null }) {
  try {
    let people: string[];
    if (task.for_everyone) {
      const all = await testerIds();
      const level = levelOf({ area: task.area ?? null });
      if (level === "Other" || !all.length) {
        people = all;
      } else {
        const roles = await rolesOf(all);
        people = all.filter((id) => levelsFor(roles.get(id) ?? []).includes(level));
      }
    } else {
      const { data } = await createAdminClient()
        .from("test_task_testers")
        .select("profile_id")
        .eq("task_id", task.id);
      people = (data ?? []).map((r) => r.profile_id as string);
    }
    await Promise.all(
      people.map((id) => notify(id, "test_task", "A new test task for you", task.title, `/testing/${task.id}`))
    );
  } catch {
    // A missed alert must not stop the task being saved.
  }
}

// A submitted report reaches the Global team.
export async function tellTheTeam(runId: string, who: string, title: string, result: string | null) {
  try {
    const people = await holders("global_admin");
    await Promise.all(
      people.map((id) =>
        notify(
          id,
          "test_report",
          `${who} sent a test report`,
          `${title}${result ? `: ${RESULT_WORD[result] ?? result}` : ""}`,
          `/global/testing/runs/${runId}`
        )
      )
    );
  } catch {
    // As above.
  }
}

// ------------------------------------------------------------------ groups
// Tasks are grouped by who the tester needs to be, then by the kind of
// test. A task's area reads "Member · Visual flow"; the "Start here"
// tasks come first in each group.

export type TaskGroup<T> = { level: string; kinds: { kind: string; tasks: T[] }[]; tasks: T[] };

export function levelOf(task: Pick<TestTask, "area">) {
  const level = (task.area ?? "").split("·")[0].trim();
  return (LEVELS as readonly string[]).includes(level) ? level : "Other";
}

export function kindOf(task: Pick<TestTask, "area" | "title">) {
  if (/^start here/i.test(task.title)) return "Start here";
  const kind = (task.area ?? "").split("·")[1]?.trim();
  return kind || "Other";
}

export function groupTasks<T>(items: T[], taskOf: (item: T) => Pick<TestTask, "area" | "title" | "priority">): TaskGroup<T>[] {
  const rank: Record<string, number> = { high: 0, normal: 1, low: 2 };
  const groups: TaskGroup<T>[] = [];
  for (const level of [...LEVELS, "Other"]) {
    const here = items.filter((i) => levelOf(taskOf(i)) === level);
    if (!here.length) continue;
    const kinds = [...KINDS, "Other"]
      .map((kind) => ({
        kind,
        tasks: here
          .filter((i) => kindOf(taskOf(i)) === kind || (kind === "Other" && !KINDS.includes(kindOf(taskOf(i)))))
          .sort((a, b) => (rank[taskOf(a).priority] ?? 1) - (rank[taskOf(b).priority] ?? 1) || taskOf(a).title.localeCompare(taskOf(b).title)),
      }))
      .filter((k) => k.tasks.length);
    groups.push({ level, kinds, tasks: here });
  }
  return groups;
}
