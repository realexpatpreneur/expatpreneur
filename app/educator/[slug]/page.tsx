import { EditList, EditRow, AddPanel } from "@/components/edit-row";
import { WorkspaceShell } from "@/components/workspace-shell";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { CourseForm, LessonForm, DeleteLessonButton } from "../forms";
import { Crumbs } from "@/components/crumbs";

export default async function EducatorCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { slug } = await params;
  const { done } = await searchParams;
  const member = await requireMember("/educator");
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!course) notFound();

  const [{ data: lessons }, { data: enrolments }] = await Promise.all([
    supabase
      .from("lessons")
      .select("*")
      .eq("course_id", course.id)
      .order("position"),
    supabase
      .from("course_progress")
      .select("profile_id, lessons, done")
      .eq("course_id", course.id),
  ]);

  const mine = course.educator_id === member.id;
  const finished = (enrolments ?? []).filter(
    (e) => e.lessons > 0 && e.done >= e.lessons
  ).length;

  return (
    <WorkspaceShell kind="edu" nav="/educator">
        <section className="sec">
          <Crumbs trail={[["Your courses", "/educator"]]} />
          <h1>{course.title}</h1>
          <p className="lead">
            {(lessons ?? []).length} lessons. {(enrolments ?? []).length} members
            started it, {finished} finished.
          </p>
          {done ? <div className="flag ok">Saved.</div> : null}
          {!mine ? (
            <div className="flag hold">
              This course belongs to someone else, so saving will be refused.
            </div>
          ) : null}
        </section>

        <section className="sec">
          <div className="gside">
            <div className="stack">
              <div className="sechead">
                <h2>Lessons</h2>
                <AddPanel label="Add a lesson">
                  <LessonForm courseId={course.id} nextPosition={(lessons ?? []).length + 1} />
                </AddPanel>
              </div>
              <EditList>
                {(lessons ?? []).map((lesson) => (
                  <EditRow
                    key={lesson.id}
                    mark={<span className="tile-mark tile-mark-ic tone-blue" style={{ fontSize: 13 }}>{lesson.position}</span>}
                    title={lesson.title}
                    meta={lesson.duration ?? undefined}
                  >
                    <LessonForm courseId={course.id} nextPosition={lesson.position} lesson={lesson} />
                    {mine ? <DeleteLessonButton id={lesson.id} courseId={course.id} /> : null}
                  </EditRow>
                ))}
              </EditList>
            </div>
            <CourseForm course={course} />
          </div>
        </section>
      </WorkspaceShell>
  );
}