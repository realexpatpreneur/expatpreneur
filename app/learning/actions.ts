"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/member";

export type LearningState = { error?: string; done?: string };

export async function enrol(_prev: LearningState, formData: FormData): Promise<LearningState> {
  const slug = String(formData.get("slug"));
  const user = await currentUser();
  if (!user) redirect(`/login?next=/learning/${slug}`);
  const supabase = await createClient();

  const { error } = await supabase
    .from("enrolments")
    .insert({ course_id: String(formData.get("course_id")), profile_id: user.id });

  if (error) {
    return {
      error: /full/i.test(error.message)
        ? "This course is full."
        : "That course is not open to you. Some are part of Village Membership.",
    };
  }

  revalidatePath(`/learning/${slug}`);
  const first = String(formData.get("first") ?? "");
  if (first) redirect(`/learning/${slug}/${first}`);
  return { done: "enrolled" };
}

// Marks a lesson done (or not), and with "next" moves straight on to it.
// Finishing the last one issues the certificate.
export async function completeLesson(formData: FormData) {
  const slug = String(formData.get("slug"));
  const user = await currentUser();
  if (!user) redirect(`/login?next=/learning/${slug}`);
  const supabase = await createClient();

  const lessonId = String(formData.get("lesson_id"));
  const courseId = String(formData.get("course_id"));
  const undo = formData.get("undo") === "1";
  const next = String(formData.get("next") ?? "");

  if (undo) {
    await supabase.from("lesson_progress").delete().eq("lesson_id", lessonId).eq("profile_id", user.id);
    await supabase.from("enrolments").update({ completed_at: null }).eq("course_id", courseId).eq("profile_id", user.id);
  } else {
    await supabase.from("lesson_progress").upsert({ lesson_id: lessonId, profile_id: user.id }, { onConflict: "lesson_id,profile_id", ignoreDuplicates: true });
  }

  const { data: code } = undo ? { data: null } : await supabase.rpc("claim_certificate", { p_course: courseId });

  revalidatePath(`/learning/${slug}`);
  revalidatePath(`/learning/${slug}/${lessonId}`);
  if (code) redirect(`/learning/${slug}/certificate?new=1`);
  if (next) redirect(`/learning/${slug}/${next}`);
}

export type QuizResult = {
  score: number;
  total: number;
  passed: boolean;
  pass_percent: number;
  results: { correct: boolean; answer: number; explain: string | null }[];
  certificate?: boolean;
  error?: string;
};

export async function submitQuiz(lessonId: string, courseId: string, slug: string, answers: number[]): Promise<QuizResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_quiz", { p_lesson: lessonId, p_answers: answers });
  if (error || !data) {
    return { score: 0, total: 0, passed: false, pass_percent: 0, results: [], error: error?.message ?? "That did not go through." };
  }
  const result = data as QuizResult;
  if (result.passed) {
    const { data: code } = await supabase.rpc("claim_certificate", { p_course: courseId });
    result.certificate = Boolean(code);
  }
  revalidatePath(`/learning/${slug}`);
  revalidatePath(`/learning/${slug}/${lessonId}`);
  return result;
}

export async function saveReview(_prev: LearningState, formData: FormData): Promise<LearningState> {
  const slug = String(formData.get("slug"));
  const user = await currentUser();
  if (!user) redirect(`/login?next=/learning/${slug}`);
  const rating = Number(formData.get("rating"));
  if (!(rating >= 1 && rating <= 5)) return { error: "Choose from one to five stars." };
  const supabase = await createClient();
  const { error } = await supabase.from("course_reviews").upsert(
    {
      course_id: String(formData.get("course_id")),
      profile_id: user.id,
      rating,
      body: String(formData.get("body") ?? "").trim() || null,
    },
    { onConflict: "course_id,profile_id" }
  );
  if (error) return { error: "Only people who started the course can review it." };
  revalidatePath(`/learning/${slug}`);
  return { done: "saved" };
}

// Kept for anything still posting to the old button.
export async function markLesson(_prev: LearningState, formData: FormData): Promise<LearningState> {
  formData.set("undo", formData.get("done") === "1" ? "1" : "0");
  await completeLesson(formData);
  return {};
}
