import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";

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

// A new task reaches the testers it is for.
export async function tellTestersAbout(task: { id: string; title: string; for_everyone: boolean }) {
  try {
    let people: string[];
    if (task.for_everyone) {
      people = await testerIds();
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
