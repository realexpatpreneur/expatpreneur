import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Crumbs } from "@/components/crumbs";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { minutesText, type Session } from "@/lib/course";
import { LocalTime } from "@/components/local-time";
import {
  CourseDetailsForm,
  CourseAccessForm,
  CurriculumBoard,
  SessionForm,
  type BoardModule,
} from "../forms";
import { setCourseStatus, deleteSession } from "../actions";

export const metadata = { title: "Course builder, ExpatPreneurs Global" };

const TABS: [string, string][] = [
  ["overview", "Overview"],
  ["curriculum", "Curriculum"],
  ["details", "Details"],
  ["access", "Price and access"],
  ["sessions", "Live sessions"],
  ["learners", "Learners"],
];

export default async function CourseBuilderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; done?: string; new?: string }>;
}) {
  const { slug } = await params;
  const { tab: asked = "overview", done, new: fresh } = await searchParams;
  const member = await requireMember(`/educator/${slug}`);
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle();
  if (!course) notFound();

  const [
    { data: modules },
    { data: lessons },
    { data: questions },
    { data: sessions },
    { data: progress },
    { data: completion },
    { data: quizzes },
    { data: rating },
  ] = await Promise.all([
    supabase.from("course_modules").select("id, title, summary, position").eq("course_id", course.id).order("position"),
    supabase
      .from("lessons")
      .select("id, title, kind, status, is_preview, minutes, video_url, module_id, position, body")
      .eq("course_id", course.id)
      .order("position"),
    supabase.from("quiz_questions").select("lesson_id, lessons!inner(course_id)").eq("lessons.course_id", course.id),
    supabase.from("course_sessions").select("id, course_id, position, title, starts_at, ends_at").eq("course_id", course.id).order("starts_at"),
    supabase.from("course_progress").select("profile_id, lessons, done").eq("course_id", course.id),
    supabase.from("lesson_completion").select("lesson_id, done").eq("course_id", course.id),
    supabase.from("quiz_results").select("lesson_id, attempts, people, average_percent, passes").eq("course_id", course.id),
    supabase.from("course_ratings").select("average, reviews").eq("course_id", course.id).maybeSingle(),
  ]);

  const mine = course.educator_id === member.id;
  const live = course.format === "live";
  const tabs = TABS.filter(([k]) => k !== "sessions" || live);
  const tab = tabs.some(([k]) => k === asked) ? asked : "overview";

  const qCount = (id: string) => (questions ?? []).filter((q) => q.lesson_id === id).length;
  const all = lessons ?? [];
  const liveLessons = all.filter((l) => l.status === "live");
  const minutes = liveLessons.reduce((n, l) => n + (l.minutes ?? 0), 0);
  const learners = progress ?? [];
  const finished = learners.filter((p) => p.lessons > 0 && p.done >= p.lessons).length;

  const board: BoardModule[] = (modules ?? []).map((m) => ({
    id: m.id,
    title: m.title,
    summary: m.summary,
    lessons: all
      .filter((l) => l.module_id === m.id)
      .map((l) => ({
        id: l.id,
        title: l.title,
        kind: l.kind,
        status: l.status,
        is_preview: l.is_preview,
        minutes: l.minutes,
        has_video: Boolean(l.video_url),
        questions: qCount(l.id),
      })),
  }));
  // A lesson whose module was removed by hand still shows, in the first
  // module, rather than vanishing from the builder.
  const loose = all.filter((l) => !l.module_id || !(modules ?? []).some((m) => m.id === l.module_id));
  if (loose.length && board.length) {
    board[0].lessons.push(
      ...loose.map((l) => ({
        id: l.id,
        title: l.title,
        kind: l.kind,
        status: l.status,
        is_preview: l.is_preview,
        minutes: l.minutes,
        has_video: Boolean(l.video_url),
        questions: qCount(l.id),
      }))
    );
  }

  // What a course needs before it is worth publishing.
  const checks: [boolean, string, string][] = [
    [Boolean(course.summary), "A one line summary", "details"],
    [Boolean(course.cover_url), "A cover image", "details"],
    [(course.outcomes ?? []).length >= 2, "At least two outcomes", "details"],
    [Boolean(course.description), "A few words about the course", "details"],
    [(modules ?? []).length > 0, "A module", "curriculum"],
    [liveLessons.length > 0, "At least one live lesson", "curriculum"],
    [
      all.filter((l) => l.kind === "quiz" && l.status === "live").every((l) => qCount(l.id) > 0),
      "Every live quiz has questions",
      "curriculum",
    ],
  ];
  if (live) checks.push([(sessions ?? []).length > 0, "A live session on a date", "sessions"]);
  const ready = checks.filter((c) => c[0]).length;
  const essentials = checks[5][0] && checks[6][0] && (!live || (sessions ?? []).length > 0);

  const state =
    course.status === "published"
      ? course.review === "approved"
        ? ["on", "Published", "Learners can find and take it."]
        : course.review === "refused"
          ? ["off", "Not approved", course.review_note || "The Global team did not approve this one."]
          : ["wait", "Waiting for the Global team", "Somebody reads every course before it goes out."]
      : course.status === "retired"
        ? ["off", "Retired", "Hidden from the catalogue. Learners who started keep it."]
        : ["off", "Draft", "Only you can see it."];

  // Learners, by name.
  const ids = learners.map((p) => p.profile_id);
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, avatar_url").in("id", ids)
    : { data: [] };

  return (
    <WorkspaceShell kind="edu" nav="/educator">
      <Crumbs trail={[["Your teaching", "/educator"], [course.title]]} />

      <section className="cb-hero">
        <div className="cb-cover" style={course.cover_url ? { backgroundImage: `url('${String(course.cover_url).replace(/'/g, "%27")}')` } : undefined}>
          {course.cover_url ? null : <Ic name="book" />}
        </div>
        <div className="cb-hero-t">
          <span className={`ed-status ${state[0] === "on" ? "on" : state[0] === "wait" ? "re-wait" : "off"}`}>{state[1]}</span>
          <h1>{course.title}</h1>
          <p>
            {[
              live ? "Live" : "Recorded",
              `${(modules ?? []).length} ${(modules ?? []).length === 1 ? "module" : "modules"}`,
              `${liveLessons.length} live ${liveLessons.length === 1 ? "lesson" : "lessons"}`,
              minutesText(minutes),
              `${learners.length} ${learners.length === 1 ? "learner" : "learners"}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="cb-hero-do">
          <Link className="btn btn-ghost" href={`/learning/${course.slug}`}>
            <Ic name="eye" />
            Preview
          </Link>
          {course.status === "published" ? (
            <form action={setCourseStatus}>
              <input type="hidden" name="id" value={course.id} />
              <input type="hidden" name="slug" value={course.slug} />
              <input type="hidden" name="status" value="draft" />
              <button className="btn btn-ghost" type="submit">Unpublish</button>
            </form>
          ) : (
            <form action={setCourseStatus}>
              <input type="hidden" name="id" value={course.id} />
              <input type="hidden" name="slug" value={course.slug} />
              <input type="hidden" name="status" value="published" />
              <button className="btn btn-primary" type="submit" disabled={!essentials}>
                <Ic name="send" />
                Publish
              </button>
            </form>
          )}
        </div>
      </section>

      {!mine ? <div className="flag hold">This course belongs to someone else, so saving will be refused.</div> : null}
      {fresh ? <div className="flag ok">Your course is started. Add a first module, then its lessons.</div> : null}
      {done && !fresh ? <div className="flag ok">Saved.</div> : null}

      <nav className="tabs set-tabs">
        {tabs.map(([key, label]) => (
          <Link key={key} href={`/educator/${course.slug}?tab=${key}`} aria-current={tab === key ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>

      <div className="cb-body">
        {tab === "overview" ? (
          <div className="cb-over">
            <div className="panel">
              <div className="cb-check-head">
                <h3>Ready to publish</h3>
                <span>
                  {ready} of {checks.length}
                </span>
              </div>
              <div className="cb-meter"><span style={{ width: `${Math.round((ready / checks.length) * 100)}%` }} /></div>
              <ul className="cb-checks">
                {checks.map(([ok, label, to]) => (
                  <li key={label} className={ok ? "ok" : ""}>
                    <span className="cb-tick">{ok ? <Ic name="check" /> : null}</span>
                    <span>{label}</span>
                    {ok ? null : (
                      <Link href={`/educator/${course.slug}?tab=${to}`}>
                        Add
                        <Ic name="arrowr" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
              <p className="muted small" style={{ marginTop: 14 }}>
                {state[2]} A change to a published course goes back to the Global team to be read again.
              </p>
            </div>
            <div className="g2 cb-nums">
              <div className="panel"><small>Learners</small><b>{learners.length}</b><span>{finished} finished</span></div>
              <div className="panel"><small>Rating</small><b>{rating?.average ?? "None yet"}</b><span>{rating?.reviews ?? 0} reviews</span></div>
              <div className="panel"><small>Lessons</small><b>{liveLessons.length}</b><span>{all.length - liveLessons.length} in draft</span></div>
              <div className="panel"><small>Length</small><b>{minutesText(minutes) || "Not set"}</b><span>Added up from the lessons</span></div>
            </div>
          </div>
        ) : null}

        {tab === "curriculum" ? (
          <CurriculumBoard key={board.map((m) => m.id + m.lessons.map((l) => l.id).join()).join("|")} courseId={course.id} slug={course.slug} modules={board} />
        ) : null}

        {tab === "details" ? <CourseDetailsForm course={course} /> : null}
        {tab === "access" ? <CourseAccessForm course={course} /> : null}

        {tab === "sessions" ? (
          <div className="gside">
            <div className="stack">
              {(sessions ?? []).length === 0 ? (
                <div className="empty"><p>No sessions yet. Add the first one, with its date and joining link.</p></div>
              ) : (
                <div className="ed-list">
                  {((sessions ?? []) as Session[]).map((s, i) => (
                    <div className="ed-row-static" key={s.id}>
                      <span className="tile-mark tile-mark-ic tone-pink"><Ic name="cal" /></span>
                      <span className="ed-t">
                        <b>{s.title || `Session ${i + 1}`}</b>
                        <small><LocalTime iso={s.starts_at} end={s.ends_at} /></small>
                      </span>
                      <form action={deleteSession}>
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="slug" value={course.slug} />
                        <button className="btn btn-ghost btn-sm" type="submit">Remove</button>
                      </form>
                    </div>
                  ))}
                </div>
              )}
              <p className="muted small">
                {course.capacity ? `Seats: ${learners.length} of ${course.capacity} taken.` : "No seat limit. Set one under Price and access."}
              </p>
            </div>
            <SessionForm courseId={course.id} slug={course.slug} />
          </div>
        ) : null}

        {tab === "learners" ? (
          <div className="cb-learn">
            <div className="panel">
              <h3>Where learners get to</h3>
              <p className="muted small">How many of the {learners.length} learners finished each lesson.</p>
              {liveLessons.length === 0 ? (
                <p className="muted small">No live lessons yet.</p>
              ) : (
                <ol className="cb-funnel">
                  {board.flatMap((m) => m.lessons).filter((l) => l.status === "live").map((l) => {
                    const n = (completion ?? []).find((c) => c.lesson_id === l.id)?.done ?? 0;
                    const pct = learners.length ? Math.round((n / learners.length) * 100) : 0;
                    const q = (quizzes ?? []).find((x) => x.lesson_id === l.id);
                    return (
                      <li key={l.id}>
                        <span className="cb-funnel-t">
                          <b>{l.title}</b>
                          <small>
                            {n} finished{q ? ` · quiz average ${q.average_percent ?? 0}%, ${q.passes} passes in ${q.attempts} tries` : ""}
                          </small>
                        </span>
                        <span className="cb-bar"><span style={{ width: `${pct}%` }} /></span>
                        <span className="cb-pct">{pct}%</span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
            <div className="panel">
              <h3>Learners</h3>
              {learners.length === 0 ? (
                <p className="muted small">Nobody has started it yet.</p>
              ) : (
                <ul className="cb-people">
                  {learners.map((p) => {
                    const who = (people ?? []).find((x) => x.id === p.profile_id);
                    const pct = p.lessons ? Math.round((p.done / p.lessons) * 100) : 0;
                    return (
                      <li key={p.profile_id}>
                        <Av name={who?.full_name ?? "Member"} src={who?.avatar_url ?? null} className="av-sm" />
                        <span className="cb-funnel-t">
                          <b>{who?.full_name ?? "A member"}</b>
                          <small>{p.done} of {p.lessons} lessons</small>
                        </span>
                        <span className="cb-bar"><span style={{ width: `${pct}%` }} /></span>
                        <span className="cb-pct">{pct}%</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </WorkspaceShell>
  );
}
