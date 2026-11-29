import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Crumbs } from "@/components/crumbs";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import type { Attachment } from "@/lib/course";
import { LessonEditor, QuizEditor, DeleteLessonForm } from "../../../forms";

export const metadata = { title: "Lesson, course builder" };

export default async function LessonEditPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  await requireMember(`/educator/${slug}/lessons/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("id, slug, title, allow_downloads").eq("slug", slug).maybeSingle();
  if (!course) notFound();

  const [{ data: lesson }, { data: modules }, { data: questions }, { data: siblings }] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, title, kind, status, is_preview, minutes, video_url, body, attachments, pass_percent, module_id, position")
      .eq("id", id)
      .eq("course_id", course.id)
      .maybeSingle(),
    supabase.from("course_modules").select("id, title, position").eq("course_id", course.id).order("position"),
    supabase.rpc("quiz_for_editing", { p_lesson: id }),
    supabase.from("lessons").select("id, title, module_id, position").eq("course_id", course.id),
  ]);
  if (!lesson) notFound();

  // The lessons in course order, for the previous and next links.
  const order = (modules ?? []).flatMap((m) =>
    (siblings ?? []).filter((l) => l.module_id === m.id).sort((a, b) => a.position - b.position)
  );
  const at = order.findIndex((l) => l.id === id);
  const prev = order[at - 1];
  const next = order[at + 1];
  const moduleName = (modules ?? []).find((m) => m.id === lesson.module_id)?.title;

  return (
    <WorkspaceShell kind="edu" nav="/educator">
      <Crumbs
        trail={[
          ["Your teaching", "/educator"],
          [course.title, `/educator/${slug}?tab=curriculum`],
          [lesson.kind === "quiz" ? "Quiz" : "Lesson"],
        ]}
      />
      <div className="le-top">
        <span className="muted small">
          {moduleName ? `${moduleName} · ` : ""}
          {lesson.kind === "quiz" ? "Quiz" : "Lesson"} {at + 1} of {order.length}
        </span>
        <span className="spacer" />
        {prev ? (
          <Link className="btn btn-ghost btn-sm" href={`/educator/${slug}/lessons/${prev.id}`}>
            Previous
          </Link>
        ) : null}
        {next ? (
          <Link className="btn btn-ghost btn-sm" href={`/educator/${slug}/lessons/${next.id}`}>
            Next
          </Link>
        ) : null}
        <Link className="btn btn-ghost btn-sm" href={`/educator/${slug}?tab=curriculum`}>
          Back to the curriculum
        </Link>
      </div>

      <LessonEditor
        lesson={{ ...lesson, attachments: (lesson.attachments ?? []) as Attachment[] }}
        slug={slug}
        modules={(modules ?? []).map((m) => ({ id: m.id, title: m.title }))}
        allowDownloads={Boolean(course.allow_downloads)}
      />

      {lesson.kind === "quiz" ? (
        <QuizEditor
          lessonId={lesson.id}
          slug={slug}
          initial={((questions ?? []) as { prompt: string; options: string[]; answer: number; explain: string | null }[]).map((q) => ({
            prompt: q.prompt,
            options: q.options,
            answer: q.answer,
            explain: q.explain ?? "",
          }))}
        />
      ) : null}

      <div className="le-danger">
        <DeleteLessonForm id={lesson.id} slug={slug} />
      </div>
    </WorkspaceShell>
  );
}
