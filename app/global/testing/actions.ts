"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireGlobal } from "@/lib/access";
import { record } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { tellTestersAbout, LEVELS, KINDS } from "@/lib/testing";

export type TaskState = { error?: string; done?: string };

// Only a path on this site, so a task cannot send a tester somewhere else.
function cleanPath(raw: string) {
  const v = raw.trim();
  if (!v) return null;
  try {
    const u = new URL(v, "https://expatpreneur.vercel.app");
    if (u.hostname !== "expatpreneur.vercel.app") return null;
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return null;
  }
}

// Writing or changing a task. Opening it, or opening it to more testers,
// tells the testers it is for.
export async function saveTask(_prev: TaskState, formData: FormData): Promise<TaskState> {
  const admin = await requireGlobal();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "") || null;
  const title = String(formData.get("title") ?? "").trim();
  const instructions = String(formData.get("instructions") ?? "").trim();
  if (title.length < 3) return { error: "Give the task a title." };
  if (!instructions) return { error: "Say what the tester should do." };

  const status = ["draft", "open", "closed"].includes(String(formData.get("status")))
    ? String(formData.get("status"))
    : "open";
  const forEveryone = formData.get("audience") !== "chosen";
  const chosen = formData.getAll("testers").map(String).filter((v) => /^[0-9a-f-]{36}$/.test(v));
  if (!forEveryone && chosen.length === 0) return { error: "Choose at least one tester, or give it to every tester." };

  // The area reads "Level · Kind", which decides which testers see it.
  const level = String(formData.get("level") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const area =
    [(LEVELS as readonly string[]).includes(level) ? level : "", KINDS.includes(kind) ? kind : ""].filter(Boolean).join(" · ") ||
    String(formData.get("area_keep") ?? "").trim() ||
    null;

  const values = {
    title,
    area,
    instructions,
    expected: String(formData.get("expected") ?? "").trim() || null,
    start_path: cleanPath(String(formData.get("start_path") ?? "")),
    priority: ["low", "normal", "high"].includes(String(formData.get("priority"))) ? String(formData.get("priority")) : "normal",
    status,
    for_everyone: forEveryone,
    due_on: String(formData.get("due_on") ?? "") || null,
    updated_at: new Date().toISOString(),
  };

  let before: { status: string; for_everyone: boolean } | null = null;
  let previous: string[] = [];
  let taskId = id;

  if (id) {
    const [{ data: was }, { data: had }] = await Promise.all([
      supabase.from("test_tasks").select("status, for_everyone").eq("id", id).maybeSingle(),
      supabase.from("test_task_testers").select("profile_id").eq("task_id", id),
    ]);
    before = was;
    previous = (had ?? []).map((r) => r.profile_id as string);
    const { error } = await supabase.from("test_tasks").update(values).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase
      .from("test_tasks")
      .insert({ ...values, created_by: admin.userId })
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: error?.message ?? "The task could not be saved." };
    taskId = data.id;
  }

  // Who it is for, when it is not for every tester.
  await supabase.from("test_task_testers").delete().eq("task_id", taskId!);
  if (!forEveryone && chosen.length) {
    await supabase.from("test_task_testers").insert(chosen.map((profile_id) => ({ task_id: taskId!, profile_id })));
  }

  // Tell people when it first opens to them.
  if (status === "open") {
    const opened = !before || before.status !== "open";
    if (opened) {
      await tellTestersAbout({ id: taskId!, title, for_everyone: forEveryone, area });
    } else if (!forEveryone) {
      const added = chosen.filter((p) => !previous.includes(p));
      await Promise.all(added.map((p) => notify(p, "test_task", "A new test task for you", title, `/testing/${taskId}`)));
    } else if (before && !before.for_everyone) {
      await tellTestersAbout({ id: taskId!, title, for_everyone: true, area });
    }
  }

  await record(admin.userId, id ? "test_task.changed" : "test_task.created", "test_task", taskId, { title, status });
  revalidatePath("/global/testing");
  revalidatePath("/testing");
  if (!id) redirect(`/global/testing/tasks/${taskId}?done=1`);
  return { done: "saved" };
}

// Judging a report: accepted, or sent back with a note saying what is
// missing. The tester is told either way.
export async function reviewRun(_prev: TaskState, formData: FormData): Promise<TaskState> {
  const admin = await requireGlobal();
  const supabase = await createClient();
  const runId = String(formData.get("run_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!["accepted", "needs_more"].includes(decision)) return { error: "Choose accept or ask for more." };
  if (decision === "needs_more" && !note) return { error: "Say what more you need, so the tester knows." };

  const { data: run, error } = await supabase
    .from("test_runs")
    .update({
      review: decision,
      review_note: note || null,
      reviewed_by: admin.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", runId)
    .select("id, task_id, tester_id")
    .maybeSingle();
  if (error || !run) return { error: error?.message ?? "That report could not be found." };

  const { data: task } = await supabase.from("test_tasks").select("title").eq("id", run.task_id).maybeSingle();
  await notify(
    run.tester_id,
    "test_review",
    decision === "accepted" ? "Your test report was accepted" : "More is needed on your test report",
    task?.title ?? null,
    `/testing/${run.task_id}`
  );
  await record(admin.userId, `test_run.${decision}`, "test_run", run.id, { task: task?.title ?? null });

  revalidatePath("/global/testing");
  revalidatePath(`/global/testing/runs/${run.id}`);
  revalidatePath(`/testing/${run.task_id}`);
  return { done: decision };
}

// A walkthrough video pinned to the top of a level on the Testing page
// (0111). The file is uploaded from the browser first; this records it.
export async function addWalkthrough(_prev: TaskState, formData: FormData): Promise<TaskState> {
  const admin = await requireGlobal();
  const supabase = await createClient();
  const level = String(formData.get("level") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const minutes = Number(formData.get("minutes") ?? "") || null;
  const video = String(formData.get("video_path") ?? "");
  const captions = String(formData.get("captions_path") ?? "") || null;
  if (!(LEVELS as readonly string[]).includes(level)) return { error: "Choose the section it goes at the top of." };
  if (title.length < 3) return { error: "Give the video a title." };
  if (!video) return { error: "Choose the video file and wait for it to finish uploading." };

  const { count } = await supabase.from("walkthrough_videos").select("id", { count: "exact", head: true }).eq("level", level);
  const { data, error } = await supabase
    .from("walkthrough_videos")
    .insert({
      level,
      title,
      minutes: minutes && minutes > 0 && minutes <= 600 ? Math.round(minutes) : null,
      video_path: video,
      captions_path: captions,
      position: count ?? 0,
      created_by: admin.userId,
    })
    .select("id")
    .single();
  if (error || !data) return { error: "That did not save. Try again." };
  await record(admin.userId, "walkthrough.added", "walkthrough_video", data.id, { level, title });
  revalidatePath("/global/testing");
  revalidatePath("/testing");
  return { done: `Pinned to the top of ${level}.` };
}

// Taking a walkthrough video down removes its files as well.
export async function removeWalkthrough(formData: FormData) {
  const admin = await requireGlobal();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const { data: row } = await supabase
    .from("walkthrough_videos")
    .select("id, level, title, video_path, captions_path")
    .eq("id", id)
    .maybeSingle();
  if (!row) return;
  await supabase.from("walkthrough_videos").delete().eq("id", row.id);
  await supabase.storage
    .from("walkthroughs")
    .remove([row.video_path, row.captions_path].filter(Boolean) as string[]);
  await record(admin.userId, "walkthrough.removed", "walkthrough_video", row.id, { level: row.level, title: row.title });
  revalidatePath("/global/testing");
  revalidatePath("/testing");
}
