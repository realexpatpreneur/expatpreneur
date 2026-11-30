"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { tellTheTeam } from "@/lib/testing";

export type TestState = { error?: string; done?: string };

async function signedIn() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/testing");
  return { supabase, user };
}

// Taking a task makes it the tester's own. The database checks that they
// are a tester and that the task is open and meant for them.
export async function takeTask(formData: FormData) {
  const { supabase, user } = await signedIn();
  const taskId = String(formData.get("task_id") ?? "");
  await supabase.from("test_runs").insert({ task_id: taskId, tester_id: user.id });
  revalidatePath("/testing");
  redirect(`/testing/${taskId}`);
}

// Only before anything was submitted.
export async function giveBack(formData: FormData) {
  const { supabase, user } = await signedIn();
  const runId = String(formData.get("run_id") ?? "");
  const taskId = String(formData.get("task_id") ?? "");
  await supabase.from("test_runs").delete().eq("id", runId).eq("tester_id", user.id).is("submitted_at", null);
  revalidatePath("/testing");
  redirect(`/testing/${taskId}`);
}

// Saving keeps the report as a draft. Submitting sends it to the Global
// team, and submitting again after "needs more" puts it back in the queue.
export async function saveReport(_prev: TestState, formData: FormData): Promise<TestState> {
  const { supabase, user } = await signedIn();
  const runId = String(formData.get("run_id") ?? "");
  const submit = formData.get("intent") === "submit";
  const result = String(formData.get("result") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();
  const steps = String(formData.get("steps") ?? "").trim();
  const device = String(formData.get("device") ?? "").trim().slice(0, 300);
  // Only paths in the tester's own folder are kept, whatever was sent.
  const screenshots = formData
    .getAll("screenshots")
    .map(String)
    .filter((p) => p.startsWith(`${user.id}/`))
    .slice(0, 12);

  if (submit) {
    if (!["passed", "failed", "blocked"].includes(result)) {
      return { error: "Choose how it went: passed, failed or blocked." };
    }
    if (!notes) return { error: "Say what happened before you send it." };
  }

  const { data: run, error } = await supabase
    .from("test_runs")
    .update({
      result: ["passed", "failed", "blocked"].includes(result) ? result : null,
      notes: notes || null,
      steps: steps || null,
      device: device || null,
      screenshots,
      ...(submit ? { submitted_at: new Date().toISOString() } : {}),
    })
    .eq("id", runId)
    .eq("tester_id", user.id)
    .select("id, task_id, result")
    .maybeSingle();

  if (error || !run) {
    return { error: "That report could not be saved. An accepted report can no longer be changed." };
  }

  if (submit) {
    const [{ data: me }, { data: task }] = await Promise.all([
      supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
      supabase.from("test_tasks").select("title").eq("id", run.task_id).maybeSingle(),
    ]);
    await tellTheTeam(run.id, me?.full_name ?? "A tester", task?.title ?? "A test task", run.result);
  }

  revalidatePath("/testing");
  revalidatePath(`/testing/${run.task_id}`);
  revalidatePath("/global/testing");
  return { done: submit ? "sent" : "saved" };
}
