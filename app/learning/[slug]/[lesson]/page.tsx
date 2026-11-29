import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { PublicPage } from "@/components/public-page";
import { Ic } from "@/components/icon";
import { Prose } from "@/components/prose";
import { VideoEmbed } from "@/components/video-embed";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { whoIsHere } from "@/lib/member";
import { minutesText, isPdf, type Attachment, type OutlineLesson } from "@/lib/course";
import { completeLesson } from "../../actions";
import { QuizTaker, EnrolButton } from "../../forms";

export const metadata = { title: "Lesson, ExpatPreneurs Global" };

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lesson: string }>;
}) {
  const { slug, lesson: wanted } = await params;
  const member = await whoIsHere();
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, tier, public_listing, status")
    .eq("slug", slug)
    .maybeSingle();
  if (!course) notFound();

  const [{ data: outlineRaw }, { data: modules }] = await Promise.all([
    supabase.rpc("course_outline", { p_course: course.id }),
    supabase.from("course_modules").select("id, title, position").eq("course_id", course.id).order("position"),
  ]);
  const outline = ((outlineRaw ?? []) as OutlineLesson[]).filter((l) => l.status === "live");

  // The lessons in the order learners take them.
  const ordered = (modules ?? []).flatMap((m) => outline.filter((l) => l.module_id === m.id).sort((a, b) => a.pos - b.pos));
  const loose = outline.filter((l) => !ordered.some((o) => o.id === l.id));
  const order = [...ordered, ...loose];

  // Old addresses used the lesson's number.
  if (/^\d+$/.test(wanted)) {
    const nth = order[Number(wanted) - 1];
    if (!nth) notFound();
    redirect(`/learning/${slug}/${nth.id}`);
  }
  if (!/^[0-9a-f-]{36}$/.test(wanted)) notFound();

  const at = order.findIndex((l) => l.id === wanted);
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, title, kind, body, video_url, minutes, attachments, pass_percent, is_preview, module_id, status")
    .eq("id", wanted)
    .eq("course_id", course.id)
    .maybeSingle();

  const [{ data: enrolment }, { data: progress }, { data: teaching }] = await Promise.all([
    member
      ? supabase.from("enrolments").select("started_at, completed_at").eq("course_id", course.id).eq("profile_id", member.id).maybeSingle()
      : Promise.resolve({ data: null }),
    member ? supabase.from("lesson_progress").select("lesson_id").eq("profile_id", member.id) : Promise.resolve({ data: [] }),
    member ? supabase.rpc("teaches_course", { p_course: course.id }) : Promise.resolve({ data: false }),
  ]);
  const teacher = Boolean(teaching);

  // Not readable: a lesson for learners only, a draft, or a course that
  // is not open to this reader.
  if (!lesson) {
    if (at < 0 && !teacher) notFound();
    redirect(`/learning/${slug}?locked=1`);
  }
  // Somebody who has not started sees only the free previews.
  if (!enrolment && !teacher && !lesson.is_preview) redirect(`/learning/${slug}`);

  if (enrolment && member) {
    await supabase.from("enrolments").update({ last_lesson_id: lesson.id }).eq("course_id", course.id).eq("profile_id", member.id);
  }

  const doneIds = new Set((progress ?? []).map((p) => p.lesson_id));
  const doneHere = order.filter((l) => doneIds.has(l.id)).length;
  const pct = order.length ? Math.round((doneHere / order.length) * 100) : 0;
  const isDone = doneIds.has(lesson.id);
  const here = at >= 0 ? at : order.length;
  const prev = order[here - 1] ?? null;
  const next = order[here + 1] ?? null;
  const moduleIndex = (modules ?? []).findIndex((m) => m.id === lesson.module_id);
  const moduleName = moduleIndex >= 0 ? (modules ?? [])[moduleIndex].title : null;

  // Files: a stored file gets a link that lasts an hour, made only once
  // the lesson itself has been allowed for this reader.
  const files = (lesson.attachments ?? []) as Attachment[];
  let links: { name: string; href: string; stored: boolean }[] = [];
  // A PDF shown in the lesson gets a second link that opens in the page
  // rather than downloading.
  let readers: { name: string; view: string; download: string }[] = [];
  if (files.length) {
    const stored = files.filter((f) => f.path);
    let signed: { path: string | null; signedUrl: string }[] = [];
    let viewing: { path: string | null; signedUrl: string }[] = [];
    if (stored.length) {
      try {
        const admin = createAdminClient();
        const shown = stored.filter((f) => f.show && isPdf(f));
        const [dl, vw] = await Promise.all([
          admin.storage.from("course-files").createSignedUrls(stored.map((f) => f.path!), 3600, { download: true }),
          shown.length
            ? admin.storage.from("course-files").createSignedUrls(shown.map((f) => f.path!), 3600)
            : Promise.resolve({ data: [] }),
        ]);
        signed = (dl.data ?? []).filter((d) => d.signedUrl) as { path: string | null; signedUrl: string }[];
        viewing = (vw.data ?? []).filter((d) => d.signedUrl) as { path: string | null; signedUrl: string }[];
      } catch {
        signed = [];
      }
    }
    readers = files
      .filter((f) => f.show && isPdf(f))
      .map((f) => ({
        name: f.name,
        view: f.path ? viewing.find((v) => v.path === f.path)?.signedUrl ?? "" : f.url ?? "",
        download: f.path ? signed.find((v) => v.path === f.path)?.signedUrl ?? "" : f.url ?? "",
      }))
      .filter((r) => r.view);
    links = files
      .map((f) => ({
        name: f.name,
        href: f.path ? signed.find((s) => s.path === f.path)?.signedUrl ?? "" : f.url ?? "",
        stored: Boolean(f.path),
      }))
      .filter((f) => f.href);
  }

  // A quiz: the questions without their answers, and whether this
  // learner has passed it before.
  const [{ data: questions }, { data: passes }] =
    lesson.kind === "quiz"
      ? await Promise.all([
          supabase.from("quiz_questions").select("id, prompt, options, position").eq("lesson_id", lesson.id).order("position"),
          member
            ? supabase.from("quiz_attempts").select("id").eq("lesson_id", lesson.id).eq("profile_id", member.id).eq("passed", true).limit(1)
            : Promise.resolve({ data: [] }),
        ])
      : [{ data: [] }, { data: [] }];

  const body = (
    <div className="lp">
      <header className="lp-top">
        <Link href={`/learning/${slug}`} className="lp-back">
          <Ic name="back" />
          <span>{course.title}</span>
        </Link>
        <span className="spacer" />
        {enrolment ? (
          <span className="lp-prog" title={`${doneHere} of ${order.length} done`}>
            <span className="lp-prog-bar"><span style={{ width: `${pct}%` }} /></span>
            <b>{pct}%</b>
          </span>
        ) : null}
      </header>

      <div className="lp-grid">
        <main className="lp-main">
          <p className="lp-kicker">
            {moduleName ? `Module ${moduleIndex + 1} · ${moduleName}` : "Lesson"}
            {lesson.is_preview && !enrolment ? <span className="cb-tag preview">Free preview</span> : null}
            {lesson.status === "draft" ? <span className="cb-tag draft">Draft, only you see it</span> : null}
          </p>
          <h1 className="lp-title">{lesson.title}</h1>
          <p className="lp-meta">
            <span>
              <Ic name={lesson.kind === "quiz" ? "check" : lesson.video_url ? "play" : "book"} />
              {lesson.kind === "quiz" ? "Quiz" : lesson.video_url ? "Video lesson" : "Reading"}
            </span>
            {lesson.minutes ? (
              <span>
                <Ic name="clock" />
                {lesson.minutes} min
              </span>
            ) : null}
            {at >= 0 ? <span>Lesson {at + 1} of {order.length}</span> : null}
          </p>

          {lesson.kind !== "quiz" ? <VideoEmbed url={lesson.video_url} title={lesson.title} /> : null}

          {readers.map((r) => (
            <div className="lp-pdf" key={r.view}>
              <div className="lp-pdf-head">
                <span className="lp-pdf-ic">PDF</span>
                <b>{r.name}</b>
                <span className="spacer" />
                <a className="btn btn-ghost btn-sm" href={r.view} target="_blank" rel="noreferrer">
                  <Ic name="external" />
                  Open full screen
                </a>
                <a className="btn btn-ghost btn-sm" href={r.download}>
                  <Ic name="download" />
                  Download
                </a>
              </div>
              <iframe src={`${r.view}#view=FitH`} title={r.name} loading="lazy" />
              <p className="lp-pdf-phone">
                On a phone, the PDF reads best opened full screen.
              </p>
            </div>
          ))}

          {lesson.body ? <Prose text={lesson.body} className="prose lp-prose" /> : null}

          {links.length ? (
            <div className="lp-files">
              <h2>Files for this lesson</h2>
              <ul>
                {links.map((f) => (
                  <li key={f.href}>
                    <a href={f.href} target="_blank" rel="noreferrer">
                      <span className="tile-mark tile-mark-ic tone-blue">
                        <Ic name={f.stored ? "download" : "external"} />
                      </span>
                      <span>{f.name}</span>
                      <small>{f.stored ? "Download" : "Open"}</small>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {lesson.kind === "quiz" ? (
            <QuizTaker
              lessonId={lesson.id}
              courseId={course.id}
              slug={slug}
              questions={(questions ?? []) as { id: string; prompt: string; options: string[] }[]}
              passPercent={lesson.pass_percent ?? 70}
              passedBefore={(passes ?? []).length > 0}
              next={next?.id ?? null}
              canTake={Boolean(enrolment) || teacher}
            />
          ) : null}

          <div className="lp-finish">
            {lesson.kind === "quiz" ? null : enrolment ? (
              isDone ? (
                <div className="lp-done">
                  <span className="lp-done-mark"><Ic name="check" /></span>
                  <span>
                    <b>Done</b>
                    <small>You finished this lesson.</small>
                  </span>
                  <form action={completeLesson}>
                    <input type="hidden" name="lesson_id" value={lesson.id} />
                    <input type="hidden" name="course_id" value={course.id} />
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="undo" value="1" />
                    <button className="btn btn-ghost btn-sm" type="submit">Mark as not done</button>
                  </form>
                </div>
              ) : (
                <form action={completeLesson} className="lp-complete">
                  <input type="hidden" name="lesson_id" value={lesson.id} />
                  <input type="hidden" name="course_id" value={course.id} />
                  <input type="hidden" name="slug" value={slug} />
                  {next ? <input type="hidden" name="next" value={next.id} /> : null}
                  <button className="btn btn-primary" type="submit">
                    <Ic name="check" />
                    {next ? "Complete and continue" : "Complete the course"}
                  </button>
                </form>
              )
            ) : member && !teacher ? (
              <div className="lp-join">
                <span>
                  <b>Enjoying the preview?</b>
                  <small>Start the course to keep going and track your progress.</small>
                </span>
                <Link className="btn btn-primary" href={`/learning/${slug}`}>
                  See the course
                </Link>
              </div>
            ) : !member ? (
              <div className="lp-join">
                <span>
                  <b>This is a free preview</b>
                  <small>The full course is inside ExpatPreneurs.</small>
                </span>
                <Link className="btn btn-primary" href={`/learning/${slug}`}>
                  See the course
                </Link>
              </div>
            ) : null}
          </div>

          <nav className="lp-nav">
            {prev ? (
              <Link href={`/learning/${slug}/${prev.id}`} className="lp-nav-a">
                <small>Previous</small>
                <b>{prev.title}</b>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/learning/${slug}/${next.id}`} className="lp-nav-a next">
                <small>Next</small>
                <b>{next.title}</b>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </main>

        <aside className="lp-side">
          <div className="lp-outline">
            <div className="lp-outline-head">
              <b>Course content</b>
              <small>
                {doneHere} of {order.length} done
                {minutesText(order.reduce((n, l) => n + (l.minutes ?? 0), 0)) ? ` · ${minutesText(order.reduce((n, l) => n + (l.minutes ?? 0), 0))}` : ""}
              </small>
            </div>
            {(modules ?? []).map((m, mi) => {
              const ls = order.filter((l) => l.module_id === m.id);
              if (!ls.length) return null;
              return (
                <div className="lp-mod" key={m.id}>
                  <p className="lp-mod-t">
                    <small>Module {mi + 1}</small>
                    {m.title}
                  </p>
                  <ol>
                    {ls.map((l) => {
                      const open = Boolean(enrolment) || teacher || l.is_preview;
                      const cls = `${l.id === lesson.id ? "is-here" : ""} ${doneIds.has(l.id) ? "is-done" : ""}`;
                      const inner = (
                        <>
                          <span className="lp-state">
                            {doneIds.has(l.id) ? <Ic name="check" /> : open ? <Ic name={l.kind === "quiz" ? "check" : l.has_video ? "play" : "book"} /> : <Ic name="lock" />}
                          </span>
                          <span className="lp-l">
                            {l.title}
                            <small>
                              {l.kind === "quiz" ? "Quiz" : l.has_video ? "Video" : "Reading"}
                              {l.minutes ? ` · ${l.minutes} min` : ""}
                              {l.is_preview && !enrolment ? " · Preview" : ""}
                            </small>
                          </span>
                        </>
                      );
                      return (
                        <li key={l.id} className={cls}>
                          {open ? <Link href={`/learning/${slug}/${l.id}`}>{inner}</Link> : <span className="lp-closed">{inner}</span>}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}
            {enrolment && doneHere === order.length && order.length ? (
              <Link className="btn btn-primary" href={`/learning/${slug}/certificate`} style={{ width: "100%", marginTop: 12 }}>
                <Ic name="star" />
                Your certificate
              </Link>
            ) : null}
            {!enrolment && member && !teacher && order[0] ? (
              <div style={{ marginTop: 12 }}>
                <EnrolButton courseId={course.id} slug={slug} first={order[0].id} />
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );

  return member ? (
    <WorkspaceShell kind="member" nav="/learning">
      {body}
    </WorkspaceShell>
  ) : (
    <PublicPage active="/learning">
      <div className="lp-public">{body}</div>
    </PublicPage>
  );
}
