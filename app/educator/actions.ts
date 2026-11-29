"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/member";
import { slugify } from "@/lib/events";

export type EducatorState = { error?: string; done?: string };

// Every write here is checked again by the database: a course, its
// modules, lessons, quizzes and sessions belong to the person teaching
// it, or to the Global team.

async function signedIn(next = "/educator") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${next}`);
  return user;
}

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const orNull = (v: string) => (v ? v : null);

function back(slug: string, tab: string, extra = "") {
  revalidatePath(`/educator/${slug}`);
  revalidatePath(`/learning/${slug}`);
  redirect(`/educator/${slug}?tab=${tab}&done=1${extra}`);
}

// --------------------------------------------------------------- course

export async function createCourse(_prev: EducatorState, fd: FormData): Promise<EducatorState> {
  const user = await signedIn();
  const title = text(fd, "title");
  if (!title) return { error: "Give the course a title." };
  const supabase = await createClient();
  const slug = slugify(title);
  const { error } = await supabase.from("courses").insert({
    title,
    slug,
    summary: orNull(text(fd, "summary")),
    format: text(fd, "format") === "live" ? "live" : "recorded",
    allow_downloads: Boolean(fd.get("allow_downloads")),
    educator_id: user.id,
    status: "draft",
  });
  if (error) return { error: "That was refused. Courses are written by Educators." };
  revalidatePath("/educator");
  redirect(`/educator/${slug}?tab=curriculum&new=1`);
}

export async function saveCourseDetails(_prev: EducatorState, fd: FormData): Promise<EducatorState> {
  await signedIn();
  const id = text(fd, "id");
  const slug = text(fd, "slug");
  const title = text(fd, "title");
  if (!title) return { error: "A title is needed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("courses")
    .update({
      title,
      summary: orNull(text(fd, "summary")),
      description: orNull(text(fd, "description")),
      cover_url: orNull(text(fd, "cover_url")),
      level: text(fd, "level") || "anyone",
      duration: orNull(text(fd, "duration")),
      format: text(fd, "format") === "live" ? "live" : "recorded",
      outcomes: text(fd, "outcomes")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    })
    .eq("id", id);
  if (error) return { error: "That was refused. Only the course's educator can change it." };
  back(slug, "details");
  return {};
}

export async function saveCourseAccess(_prev: EducatorState, fd: FormData): Promise<EducatorState> {
  await signedIn();
  const id = text(fd, "id");
  const slug = text(fd, "slug");
  const price = Number(fd.get("price") ?? 0);
  const member = text(fd, "member_price");
  const capacity = text(fd, "capacity");
  if (!Number.isFinite(price) || price < 0) return { error: "The price has to be a number, zero or more." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("courses")
    .update({
      price_cents: Math.round(price * 100),
      member_price_cents: member === "" ? null : Math.round(Number(member) * 100),
      currency: text(fd, "currency") || "EUR",
      tier: text(fd, "tier") === "paid" ? "paid" : "all",
      public_listing: Boolean(fd.get("public_listing")),
      allow_downloads: Boolean(fd.get("allow_downloads")),
      capacity: capacity === "" ? null : Math.max(1, Math.round(Number(capacity))),
    })
    .eq("id", id);
  if (error) return { error: "That was refused. Check the numbers and try again." };
  back(slug, "access");
  return {};
}

export async function setCourseStatus(fd: FormData) {
  await signedIn();
  const id = text(fd, "id");
  const slug = text(fd, "slug");
  const status = text(fd, "status");
  if (!["draft", "published", "retired"].includes(status)) return;
  const supabase = await createClient();
  await supabase.from("courses").update({ status }).eq("id", id);
  back(slug, "overview");
}

// -------------------------------------------------------------- modules

export async function addModule(fd: FormData) {
  await signedIn();
  const courseId = text(fd, "course_id");
  const slug = text(fd, "slug");
  const title = text(fd, "title") || "New module";
  const supabase = await createClient();
  const { data: last } = await supabase
    .from("course_modules")
    .select("position")
    .eq("course_id", courseId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  await supabase
    .from("course_modules")
    .insert({ course_id: courseId, title, summary: orNull(text(fd, "summary")), position: (last?.position ?? 0) + 1 });
  back(slug, "curriculum");
}

export async function saveModule(fd: FormData) {
  await signedIn();
  const slug = text(fd, "slug");
  const title = text(fd, "title");
  if (!title) return;
  const supabase = await createClient();
  await supabase
    .from("course_modules")
    .update({ title, summary: orNull(text(fd, "summary")) })
    .eq("id", text(fd, "id"));
  back(slug, "curriculum");
}

// A module with lessons in it hands them to the module before it (or the
// next one), so taking a module away never loses a lesson.
export async function deleteModule(fd: FormData) {
  await signedIn();
  const slug = text(fd, "slug");
  const id = text(fd, "id");
  const courseId = text(fd, "course_id");
  const supabase = await createClient();
  const { data: modules } = await supabase
    .from("course_modules")
    .select("id, position")
    .eq("course_id", courseId)
    .order("position");
  const list = modules ?? [];
  const at = list.findIndex((m) => m.id === id);
  const heir = list[at - 1] ?? list[at + 1] ?? null;
  if (heir) {
    const { data: theirs } = await supabase
      .from("lessons")
      .select("position")
      .eq("module_id", heir.id)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const start = theirs?.position ?? 0;
    const { data: moving } = await supabase
      .from("lessons")
      .select("id, position")
      .eq("module_id", id)
      .order("position");
    for (const [i, l] of (moving ?? []).entries()) {
      await supabase.from("lessons").update({ module_id: heir.id, position: start + i + 1 }).eq("id", l.id);
    }
  }
  await supabase.from("course_modules").delete().eq("id", id);
  back(slug, "curriculum");
}

// The whole outline in its new order, as the educator dragged it.
export async function saveOrder(courseId: string, slug: string, order: { id: string; lessons: string[] }[]) {
  await signedIn();
  const supabase = await createClient();
  for (const [mi, m] of order.entries()) {
    await supabase.from("course_modules").update({ position: mi + 1 }).eq("id", m.id).eq("course_id", courseId);
    for (const [li, lessonId] of m.lessons.entries()) {
      await supabase
        .from("lessons")
        .update({ module_id: m.id, position: li + 1 })
        .eq("id", lessonId)
        .eq("course_id", courseId);
    }
  }
  revalidatePath(`/educator/${slug}`);
  revalidatePath(`/learning/${slug}`);
  return { ok: true };
}

// -------------------------------------------------------------- lessons

export async function addLesson(fd: FormData) {
  await signedIn();
  const courseId = text(fd, "course_id");
  const moduleId = text(fd, "module_id");
  const slug = text(fd, "slug");
  const kind = text(fd, "kind") === "quiz" ? "quiz" : "lesson";
  const title = text(fd, "title") || (kind === "quiz" ? "Check what you learned" : "New lesson");
  const supabase = await createClient();
  const { data: last } = await supabase
    .from("lessons")
    .select("position")
    .eq("module_id", moduleId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: made, error } = await supabase
    .from("lessons")
    .insert({
      course_id: courseId,
      module_id: moduleId || null,
      title,
      kind,
      status: "draft",
      position: (last?.position ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error || !made) back(slug, "curriculum", "&error=lesson");
  revalidatePath(`/educator/${slug}`);
  redirect(`/educator/${slug}/lessons/${made!.id}`);
}

export async function saveLesson(_prev: EducatorState, fd: FormData): Promise<EducatorState> {
  await signedIn();
  const id = text(fd, "id");
  const slug = text(fd, "slug");
  const title = text(fd, "title");
  if (!title) return { error: "A lesson needs a title." };

  let attachments: { name: string; path?: string; url?: string; show?: boolean }[] = [];
  try {
    attachments = JSON.parse(text(fd, "attachments") || "[]");
  } catch {
    attachments = [];
  }
  attachments = attachments
    .filter((a) => a && a.name && (a.path || /^https?:\/\//.test(a.url ?? "")))
    .map((a) => ({
      name: String(a.name).slice(0, 200),
      ...(a.path ? { path: String(a.path) } : { url: String(a.url) }),
      ...(a.show ? { show: true } : {}),
    }))
    .slice(0, 20);

  const minutes = text(fd, "minutes");
  const pass = Number(text(fd, "pass_percent") || 70);
  const video = text(fd, "video_url");
  if (video && !/^https?:\/\//.test(video)) return { error: "The video link should start with https://" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("lessons")
    .update({
      title,
      module_id: orNull(text(fd, "module_id")),
      status: text(fd, "status") === "live" ? "live" : "draft",
      is_preview: Boolean(fd.get("is_preview")),
      minutes: minutes === "" ? null : Math.max(0, Math.round(Number(minutes))),
      duration: minutes === "" ? null : `${Math.round(Number(minutes))} minutes`,
      video_url: orNull(video),
      body: orNull(text(fd, "body")),
      attachments,
      pass_percent: Math.min(100, Math.max(0, Math.round(pass))),
    })
    .eq("id", id);
  if (error) return { error: "That was refused. Only the course's educator can change it." };

  revalidatePath(`/educator/${slug}`);
  revalidatePath(`/learning/${slug}`);
  revalidatePath(`/educator/${slug}/lessons/${id}`);
  return { done: "saved" };
}

export async function deleteLesson(fd: FormData) {
  await signedIn();
  const slug = text(fd, "slug");
  const supabase = await createClient();
  await supabase.from("lessons").delete().eq("id", text(fd, "id"));
  back(slug, "curriculum");
}

// The quiz is saved whole: the questions as they stand replace the ones
// before, in the order shown.
export async function saveQuiz(
  lessonId: string,
  slug: string,
  questions: { prompt: string; options: string[]; answer: number; explain: string }[]
): Promise<{ error?: string; done?: boolean }> {
  await signedIn();
  const clean = questions
    .map((q) => ({
      prompt: q.prompt.trim(),
      options: q.options.map((o) => o.trim()).filter(Boolean),
      answer: q.answer,
      explain: q.explain.trim(),
    }))
    .filter((q) => q.prompt);
  for (const [i, q] of clean.entries()) {
    if (q.options.length < 2) return { error: `Question ${i + 1} needs at least two answers.` };
    if (q.answer < 0 || q.answer >= q.options.length) return { error: `Pick the right answer for question ${i + 1}.` };
  }
  const supabase = await createClient();
  const { error: gone } = await supabase.from("quiz_questions").delete().eq("lesson_id", lessonId);
  if (gone) return { error: "That was refused. Only the course's educator can change its quiz." };
  if (clean.length) {
    const { error } = await supabase.from("quiz_questions").insert(
      clean.map((q, i) => ({
        lesson_id: lessonId,
        position: i + 1,
        prompt: q.prompt,
        options: q.options,
        answer: q.answer,
        explain: q.explain || null,
      }))
    );
    if (error) return { error: "The questions did not save. Try again." };
  }
  revalidatePath(`/educator/${slug}/lessons/${lessonId}`);
  return { done: true };
}

// ------------------------------------------------------------- sessions

export async function addSession(_prev: EducatorState, fd: FormData): Promise<EducatorState> {
  await signedIn();
  const courseId = text(fd, "course_id");
  const slug = text(fd, "slug");
  const title = text(fd, "title") || "Live session";
  const starts = text(fd, "starts_at");
  const ends = text(fd, "ends_at");
  const tz = Number(text(fd, "tz") || 0);
  if (!starts) return { error: "When does it start?" };
  const toIso = (local: string) => new Date(new Date(`${local}:00Z`).getTime() + tz * 60000).toISOString();
  const link = text(fd, "join_url");
  if (link && !/^https?:\/\//.test(link)) return { error: "The joining link should start with https://" };
  const supabase = await createClient();
  const { count } = await supabase
    .from("course_sessions")
    .select("id", { count: "exact", head: true })
    .eq("course_id", courseId);
  const { error } = await supabase.from("course_sessions").insert({
    course_id: courseId,
    title,
    starts_at: toIso(starts),
    ends_at: ends ? toIso(ends) : null,
    join_url: orNull(link),
    position: (count ?? 0) + 1,
  });
  if (error) return { error: "That was refused. Only the course's educator can add sessions." };
  back(slug, "sessions");
  return {};
}

export async function deleteSession(fd: FormData) {
  await signedIn();
  const slug = text(fd, "slug");
  const supabase = await createClient();
  await supabase.from("course_sessions").delete().eq("id", text(fd, "id"));
  back(slug, "sessions");
}
