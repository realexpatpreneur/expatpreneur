"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import {
  createCourse,
  saveCourseDetails,
  saveCourseAccess,
  addModule,
  saveModule,
  deleteModule,
  saveOrder,
  addLesson,
  saveLesson,
  deleteLesson,
  saveQuiz,
  addSession,
  type EducatorState,
} from "./actions";
import { Uploader } from "@/components/uploader";
import { Ic } from "@/components/icon";
import { Prose } from "@/components/prose";
import { videoEmbed, isPdf, type Attachment } from "@/lib/course";
import { createClient } from "@/lib/supabase/client";

// ------------------------------------------------------------ new course

export function CreateCourseForm() {
  const [state, action, pending] = useActionState<EducatorState, FormData>(createCourse, {});
  const [format, setFormat] = useState("recorded");
  return (
    <form action={action} className="panel cb-new">
      <h3>Start a course</h3>
      <p className="muted small">A title and a line is enough to begin. Everything else comes as you build it.</p>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <label className="field">
        <span>Title</span>
        <input name="title" required placeholder="Pricing your services across markets" />
      </label>
      <label className="field">
        <span>One line about it</span>
        <input name="summary" placeholder="What somebody gets from it, in a sentence" />
      </label>
      <div className="cb-pick">
        {[
          ["recorded", "Recorded", "Lessons people take in their own time", "play"],
          ["live", "Live", "Sessions on dates, with a seat limit", "cal"],
        ].map(([value, label, line, icon]) => (
          <label key={value} className={`cb-pick-o ${format === value ? "on" : ""}`}>
            <input type="radio" name="format" value={value} checked={format === value} onChange={() => setFormat(value)} />
            <Ic name={icon} />
            <span>
              <b>{label}</b>
              <small>{line}</small>
            </span>
          </label>
        ))}
      </div>
      <label className="check">
        <input type="checkbox" name="allow_downloads" />
        <span>
          <b>Let learners download the course files</b>
          <small>Off keeps your PDFs to read inside the lessons only, and your other files to yourself. You can change it later.</small>
        </span>
      </label>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Starting" : "Start building"}
      </button>
    </form>
  );
}

// --------------------------------------------------------------- details

type CourseRow = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  level: string | null;
  duration: string | null;
  format?: string | null;
  outcomes?: string[] | null;
  cover_url?: string | null;
  tier: string;
  price_cents?: number;
  member_price_cents?: number | null;
  currency?: string | null;
  public_listing?: boolean;
  capacity?: number | null;
  allow_downloads?: boolean;
};

function Saved({ state }: { state: EducatorState }) {
  if (state.error) return <div className="flag hold">{state.error}</div>;
  return null;
}

export function CourseDetailsForm({ course }: { course: CourseRow }) {
  const [state, action, pending] = useActionState<EducatorState, FormData>(saveCourseDetails, {});
  const [about, setAbout] = useState(course.description ?? "");
  const [show, setShow] = useState<"write" | "preview">("write");
  return (
    <form action={action} className="cb-form">
      <Saved state={state} />
      <input type="hidden" name="id" value={course.id} />
      <input type="hidden" name="slug" value={course.slug} />

      <div className="set-sec">
        <div className="set-label">
          <h3>The basics</h3>
          <p>What people see first, in the catalogue and at the top of the course.</p>
        </div>
        <div className="set-body-col">
          <Uploader name="cover_url" folder="courses" label="Cover image" current={course.cover_url} hint="A wide photo works best, at least 1200 pixels across." />
          <label className="field">
            <span>Title</span>
            <input name="title" required defaultValue={course.title} />
          </label>
          <label className="field">
            <span>One line</span>
            <input name="summary" defaultValue={course.summary ?? ""} />
          </label>
          <div className="g2">
            <label className="field">
              <span>Live or recorded</span>
              <select name="format" defaultValue={course.format ?? "recorded"}>
                <option value="recorded">Recorded, taken any time</option>
                <option value="live">Live, on dates</option>
              </select>
            </label>
            <label className="field">
              <span>Who it is for</span>
              <select name="level" defaultValue={course.level ?? "anyone"}>
                <option value="anyone">Anyone</option>
                <option value="starting out">Starting out</option>
                <option value="running it">Already running it</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>How long, in your words</span>
            <input name="duration" defaultValue={course.duration ?? ""} placeholder="About an hour, over a week" />
            <span className="hint">Optional. The course page also adds up the minutes of every lesson.</span>
          </label>
        </div>
      </div>

      <div className="set-sec">
        <div className="set-label">
          <h3>What they will learn</h3>
          <p>The first thing somebody reads on the course page. One outcome per line.</p>
        </div>
        <div className="set-body-col">
          <label className="field">
            <span>Outcomes</span>
            <textarea
              name="outcomes"
              rows={5}
              defaultValue={(course.outcomes ?? []).join("\n")}
              placeholder={"Price work without apologising for it\nSay no to the wrong client"}
            />
          </label>
        </div>
      </div>

      <div className="set-sec">
        <div className="set-label">
          <h3>About the course</h3>
          <p>
            Who it is for, why you teach it, what to bring. Use ## for a heading, - for a point, **bold** and [a link](https://).
          </p>
        </div>
        <div className="set-body-col">
          <div className="cb-write">
            <div className="cb-write-tabs">
              <button type="button" className={show === "write" ? "on" : ""} onClick={() => setShow("write")}>Write</button>
              <button type="button" className={show === "preview" ? "on" : ""} onClick={() => setShow("preview")}>Preview</button>
            </div>
            <textarea
              name="description"
              rows={10}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              hidden={show !== "write"}
            />
            {show === "preview" ? <div className="cb-preview"><Prose text={about || "Nothing written yet."} /></div> : null}
          </div>
        </div>
      </div>

      <div className="cb-savebar">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Saving" : "Save details"}
        </button>
      </div>
    </form>
  );
}

// ----------------------------------------------------------------- access

export function CourseAccessForm({ course }: { course: CourseRow }) {
  const [state, action, pending] = useActionState<EducatorState, FormData>(saveCourseAccess, {});
  return (
    <form action={action} className="cb-form">
      <Saved state={state} />
      <input type="hidden" name="id" value={course.id} />
      <input type="hidden" name="slug" value={course.slug} />

      <div className="set-sec">
        <div className="set-label">
          <h3>Price</h3>
          <p>Zero makes it free. Members can be given their own price.</p>
        </div>
        <div className="set-body-col">
          <div className="g3">
            <label className="field">
              <span>Price for everybody</span>
              <input name="price" type="number" min={0} step="1" defaultValue={(course.price_cents ?? 0) / 100} />
            </label>
            <label className="field">
              <span>Price for members</span>
              <input
                name="member_price"
                type="number"
                min={0}
                step="1"
                placeholder="Same"
                defaultValue={course.member_price_cents == null ? "" : course.member_price_cents / 100}
              />
            </label>
            <label className="field">
              <span>Currency</span>
              <select name="currency" defaultValue={course.currency ?? "EUR"}>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="AED">AED</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="set-sec">
        <div className="set-label">
          <h3>Who can take it</h3>
          <p>Inside the network only, or listed on the public site too.</p>
        </div>
        <div className="set-body-col">
          <label className="field">
            <span>Members</span>
            <select name="tier" defaultValue={course.tier}>
              <option value="all">Every member</option>
              <option value="paid">Village Members only</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" name="public_listing" defaultChecked={course.public_listing ?? true} />
            <span>
              <b>List it on the public site</b>
              <small>People who are not members can find it and see its outline and free previews.</small>
            </span>
          </label>
        </div>
      </div>

      <div className="set-sec">
        <div className="set-label">
          <h3>Your files</h3>
          <p>Whether learners can keep copies of the PDFs and other files on your lessons.</p>
        </div>
        <div className="set-body-col">
          <label className="check">
            <input type="checkbox" name="allow_downloads" defaultChecked={course.allow_downloads ?? false} />
            <span>
              <b>Let learners download the course files</b>
              <small>
                Off: PDFs shown in a lesson can be read there but not downloaded or printed, and other files you upload are not handed out.
                On: learners can download every file. Links you add to other sites stay links either way.
              </small>
            </span>
          </label>
        </div>
      </div>

      <div className="set-sec">
        <div className="set-label">
          <h3>Seats</h3>
          <p>For a live course, how many people it takes. Leave empty for no limit.</p>
        </div>
        <div className="set-body-col">
          <label className="field" style={{ maxWidth: 200 }}>
            <span>Seat limit</span>
            <input name="capacity" type="number" min={1} defaultValue={course.capacity ?? ""} placeholder="No limit" />
          </label>
        </div>
      </div>

      <div className="cb-savebar">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Saving" : "Save price and access"}
        </button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------- curriculum

export type BoardLesson = {
  id: string;
  title: string;
  kind: string;
  status: string;
  is_preview: boolean;
  minutes: number | null;
  has_video: boolean;
  questions?: number;
};
export type BoardModule = { id: string; title: string; summary: string | null; lessons: BoardLesson[] };

export function CurriculumBoard({
  courseId,
  slug,
  modules: initial,
}: {
  courseId: string;
  slug: string;
  modules: BoardModule[];
}) {
  const [modules, setModules] = useState(initial);
  const [drag, setDrag] = useState<{ type: "lesson" | "module"; id: string } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const [saved, setSaved] = useState(false);

  function commit(next: BoardModule[]) {
    setModules(next);
    setSaved(false);
    start(async () => {
      await saveOrder(
        courseId,
        slug,
        next.map((m) => ({ id: m.id, lessons: m.lessons.map((l) => l.id) }))
      );
      setSaved(true);
    });
  }

  function moveLesson(lessonId: string, toModule: string, toIndex: number) {
    const next = modules.map((m) => ({ ...m, lessons: [...m.lessons] }));
    let item: BoardLesson | undefined;
    for (const m of next) {
      const i = m.lessons.findIndex((l) => l.id === lessonId);
      if (i >= 0) {
        item = m.lessons.splice(i, 1)[0];
        break;
      }
    }
    const target = next.find((m) => m.id === toModule);
    if (!item || !target) return;
    target.lessons.splice(Math.max(0, Math.min(toIndex, target.lessons.length)), 0, item);
    commit(next);
  }

  function moveModule(moduleId: string, toIndex: number) {
    const next = [...modules];
    const i = next.findIndex((m) => m.id === moduleId);
    if (i < 0) return;
    const [m] = next.splice(i, 1);
    next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, m);
    commit(next);
  }

  function step(lessonId: string, by: -1 | 1) {
    const mi = modules.findIndex((m) => m.lessons.some((l) => l.id === lessonId));
    if (mi < 0) return;
    const li = modules[mi].lessons.findIndex((l) => l.id === lessonId);
    const target = li + by;
    if (target >= 0 && target < modules[mi].lessons.length) {
      moveLesson(lessonId, modules[mi].id, target);
    } else if (by === -1 && mi > 0) {
      moveLesson(lessonId, modules[mi - 1].id, modules[mi - 1].lessons.length);
    } else if (by === 1 && mi < modules.length - 1) {
      moveLesson(lessonId, modules[mi + 1].id, 0);
    }
  }

  const total = modules.reduce((n, m) => n + m.lessons.length, 0);

  return (
    <div className="cb-board">
      <div className="cb-board-head">
        <p className="muted small">
          {modules.length} {modules.length === 1 ? "module" : "modules"}, {total} {total === 1 ? "lesson" : "lessons"}. Drag to rearrange, or use the arrows.
        </p>
        <span className={`cb-saving ${saving ? "on" : saved ? "done" : ""}`}>
          {saving ? "Saving the order" : saved ? "Order saved" : ""}
        </span>
      </div>

      {modules.map((m, mi) => (
        <section
          key={m.id}
          className={`cb-module ${over === `m:${m.id}` ? "over" : ""} ${drag?.id === m.id ? "dragging" : ""}`}
          onDragOver={(e) => {
            if (!drag) return;
            e.preventDefault();
            setOver(`m:${m.id}`);
          }}
          onDragLeave={() => setOver(null)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(null);
            if (drag?.type === "module") moveModule(drag.id, mi);
            if (drag?.type === "lesson") moveLesson(drag.id, m.id, m.lessons.length);
            setDrag(null);
          }}
        >
          <header className="cb-module-head">
            <span
              className="cb-grip"
              draggable
              onDragStart={() => setDrag({ type: "module", id: m.id })}
              onDragEnd={() => setDrag(null)}
              title="Drag to move this module"
              aria-hidden="true"
            >
              <Ic name="grid" />
            </span>
            <div className="cb-module-t">
              <small>Module {mi + 1}</small>
              <b>{m.title}</b>
              {m.summary ? <em>{m.summary}</em> : null}
            </div>
            <div className="cb-module-do">
              <button type="button" className="cb-arrow" disabled={mi === 0} onClick={() => moveModule(m.id, mi - 1)} aria-label="Move module up">
                <Ic name="chevd" />
              </button>
              <button type="button" className="cb-arrow down" disabled={mi === modules.length - 1} onClick={() => moveModule(m.id, mi + 1)} aria-label="Move module down">
                <Ic name="chevd" />
              </button>
              <details className="cb-menu">
                <summary aria-label="Module options">
                  <Ic name="more" />
                </summary>
                <div className="cb-menu-body">
                  <form action={saveModule}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="slug" value={slug} />
                    <label className="field">
                      <span>Module name</span>
                      <input name="title" defaultValue={m.title} required />
                    </label>
                    <label className="field">
                      <span>A line under it</span>
                      <input name="summary" defaultValue={m.summary ?? ""} />
                    </label>
                    <button className="btn btn-primary btn-sm" type="submit">Save</button>
                  </form>
                  <form action={deleteModule} className="cb-danger">
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="course_id" value={courseId} />
                    <input type="hidden" name="slug" value={slug} />
                    <button className="btn btn-ghost btn-sm" type="submit">
                      Remove module{m.lessons.length ? ", keep its lessons" : ""}
                    </button>
                  </form>
                </div>
              </details>
            </div>
          </header>

          <ol className="cb-lessons">
            {m.lessons.length === 0 ? <li className="cb-empty">No lessons yet. Add one below, or drag one here.</li> : null}
            {m.lessons.map((l, li) => (
              <li
                key={l.id}
                className={`cb-lesson ${over === `l:${l.id}` ? "over" : ""} ${drag?.id === l.id ? "dragging" : ""}`}
                draggable
                onDragStart={(e) => {
                  e.stopPropagation();
                  setDrag({ type: "lesson", id: l.id });
                }}
                onDragEnd={() => setDrag(null)}
                onDragOver={(e) => {
                  if (drag?.type !== "lesson") return;
                  e.preventDefault();
                  e.stopPropagation();
                  setOver(`l:${l.id}`);
                }}
                onDrop={(e) => {
                  if (drag?.type !== "lesson") return;
                  e.preventDefault();
                  e.stopPropagation();
                  setOver(null);
                  moveLesson(drag.id, m.id, li);
                  setDrag(null);
                }}
              >
                <span className="cb-grip" aria-hidden="true">
                  <Ic name="grid" />
                </span>
                <span className={`cb-kind ${l.kind === "quiz" ? "quiz" : l.has_video ? "video" : "text"}`}>
                  <Ic name={l.kind === "quiz" ? "check" : l.has_video ? "play" : "book"} />
                </span>
                <Link href={`/educator/${slug}/lessons/${l.id}`} className="cb-lesson-t">
                  <b>{l.title}</b>
                  <small>
                    {[
                      l.kind === "quiz" ? `Quiz, ${l.questions ?? 0} ${(l.questions ?? 0) === 1 ? "question" : "questions"}` : l.has_video ? "Video" : "Reading",
                      l.minutes ? `${l.minutes} min` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </Link>
                {l.is_preview ? <span className="cb-tag preview">Free preview</span> : null}
                <span className={`cb-tag ${l.status === "live" ? "live" : "draft"}`}>{l.status === "live" ? "Live" : "Draft"}</span>
                <span className="cb-steps">
                  <button type="button" className="cb-arrow" onClick={() => step(l.id, -1)} disabled={mi === 0 && li === 0} aria-label="Move lesson up">
                    <Ic name="chevd" />
                  </button>
                  <button
                    type="button"
                    className="cb-arrow down"
                    onClick={() => step(l.id, 1)}
                    disabled={mi === modules.length - 1 && li === m.lessons.length - 1}
                    aria-label="Move lesson down"
                  >
                    <Ic name="chevd" />
                  </button>
                </span>
              </li>
            ))}
          </ol>

          <div className="cb-add">
            <form action={addLesson}>
              <input type="hidden" name="course_id" value={courseId} />
              <input type="hidden" name="module_id" value={m.id} />
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="kind" value="lesson" />
              <button className="cb-add-btn" type="submit">
                <Ic name="plus" />
                Lesson
              </button>
            </form>
            <form action={addLesson}>
              <input type="hidden" name="course_id" value={courseId} />
              <input type="hidden" name="module_id" value={m.id} />
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="kind" value="quiz" />
              <button className="cb-add-btn" type="submit">
                <Ic name="check" />
                Quiz
              </button>
            </form>
          </div>
        </section>
      ))}

      <form action={addModule} className="cb-newmodule">
        <input type="hidden" name="course_id" value={courseId} />
        <input type="hidden" name="slug" value={slug} />
        <Ic name="plus" />
        <input name="title" placeholder={modules.length ? "Name the next module" : "Name your first module, for example Getting started"} required />
        <button className="btn btn-primary btn-sm" type="submit">Add module</button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------- lesson editor

type LessonRow = {
  id: string;
  title: string;
  kind: string;
  status: string;
  is_preview: boolean;
  minutes: number | null;
  video_url: string | null;
  body: string | null;
  attachments: Attachment[] | null;
  pass_percent: number | null;
  module_id: string | null;
};

export function LessonEditor({
  lesson,
  slug,
  modules,
  allowDownloads = false,
}: {
  lesson: LessonRow;
  slug: string;
  modules: { id: string; title: string }[];
  allowDownloads?: boolean;
}) {
  const [state, action, pending] = useActionState<EducatorState, FormData>(saveLesson, {});
  const [video, setVideo] = useState(lesson.video_url ?? "");
  const [body, setBody] = useState(lesson.body ?? "");
  const [show, setShow] = useState<"write" | "preview">("write");
  const [files, setFiles] = useState<Attachment[]>(lesson.attachments ?? []);
  const [live, setLive] = useState(lesson.status === "live");
  const embed = videoEmbed(video);
  const quiz = lesson.kind === "quiz";

  return (
    <form action={action} className="le">
      <input type="hidden" name="id" value={lesson.id} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="attachments" value={JSON.stringify(files)} />
      <input type="hidden" name="status" value={live ? "live" : "draft"} />

      <div className="le-main">
        <input className="le-title" name="title" defaultValue={lesson.title} required aria-label="Lesson title" placeholder="Lesson title" />

        {!quiz ? (
          <div className="le-block">
            <label className="field">
              <span>Video</span>
              <input
                name="video_url"
                value={video}
                onChange={(e) => setVideo(e.target.value)}
                placeholder="Paste a YouTube, Vimeo or Loom link"
              />
              <span className="hint">
                {video
                  ? embed
                    ? `Plays inside the lesson, from ${embed.provider}.`
                    : "Not a YouTube, Vimeo or Loom link, so learners get a button that opens it."
                  : "Optional. Unlisted videos work well."}
              </span>
            </label>
            {embed ? (
              <div className="lv-video">
                <iframe src={embed.src} title="Video preview" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              </div>
            ) : null}
          </div>
        ) : (
          <input type="hidden" name="video_url" value="" />
        )}

        <div className="le-block">
          <div className="cb-write">
            <div className="cb-write-tabs">
              <span className="cb-write-label">{quiz ? "Before the questions" : "The lesson"}</span>
              <button type="button" className={show === "write" ? "on" : ""} onClick={() => setShow("write")}>Write</button>
              <button type="button" className={show === "preview" ? "on" : ""} onClick={() => setShow("preview")}>Preview</button>
            </div>
            <textarea
              name="body"
              rows={quiz ? 4 : 16}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              hidden={show !== "write"}
              placeholder={
                quiz
                  ? "A line to set up the quiz. Optional."
                  : "Write the lesson. ## makes a heading, - a point, 1. a step, **bold**, [a link](https://)."
              }
            />
            {show === "preview" ? <div className="cb-preview"><Prose text={body || "Nothing written yet."} /></div> : null}
          </div>
        </div>

        {!quiz ? <FilesBlock files={files} setFiles={setFiles} allowDownloads={allowDownloads} slug={slug} /> : null}
      </div>

      <aside className="le-side">
        <div className="panel le-publish">
          <div className="le-state">
            <span className={`cb-tag ${live ? "live" : "draft"}`}>{live ? "Live" : "Draft"}</span>
            <small>{live ? "Learners can open it." : "Only you can see it."}</small>
          </div>
          <label className="le-switch">
            <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} />
            <span className="le-knob" aria-hidden="true" />
            <span>Live for learners</span>
          </label>
          {state.error ? <div className="flag hold">{state.error}</div> : null}
          {state.done && !pending ? <div className="flag ok">Saved.</div> : null}
          <button className="btn btn-primary" type="submit" disabled={pending} style={{ width: "100%" }}>
            {pending ? "Saving" : "Save lesson"}
          </button>
          <Link className="btn btn-ghost" href={`/learning/${slug}/${lesson.id}`} style={{ width: "100%" }}>
            See it as a learner
          </Link>
        </div>

        <div className="panel">
          <label className="field">
            <span>Module</span>
            <select name="module_id" defaultValue={lesson.module_id ?? ""}>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Minutes</span>
            <input name="minutes" type="number" min={0} defaultValue={lesson.minutes ?? ""} placeholder="12" />
          </label>
          {quiz ? (
            <label className="field">
              <span>Pass mark, percent</span>
              <input name="pass_percent" type="number" min={0} max={100} defaultValue={lesson.pass_percent ?? 70} />
            </label>
          ) : (
            <input type="hidden" name="pass_percent" value={lesson.pass_percent ?? 70} />
          )}
          <label className="check">
            <input type="checkbox" name="is_preview" defaultChecked={lesson.is_preview} />
            <span>
              <b>Free preview</b>
              <small>Anybody who can see the course can open this one, before they start or buy it.</small>
            </span>
          </label>
        </div>
      </aside>
    </form>
  );
}

function FilesBlock({
  files,
  setFiles,
  allowDownloads,
  slug,
}: {
  files: Attachment[];
  setFiles: (f: Attachment[]) => void;
  allowDownloads: boolean;
  slug: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [name, setName] = useState("");

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("signed out");
      const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
      const path = `${user.id}/${Date.now()}-${safe}`;
      const { error: up } = await supabase.storage.from("course-files").upload(path, file, { upsert: false });
      if (up) throw up;
      // A PDF is shown in the lesson to read by default.
      const pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      setFiles([...files, { name: file.name, path, ...(pdf ? { show: true } : {}) }]);
    } catch {
      setError("That did not upload. Documents, spreadsheets, slides, PDFs and images, under 50 megabytes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="le-block">
      <div className="le-files-head">
        <b>Files to download</b>
        <small>PDFs, worksheets, templates, slides. A PDF can be shown in the lesson to read on the page. Only learners who can open the lesson get them.</small>
      </div>
      <p className={`le-dl ${allowDownloads ? "on" : ""}`}>
        <Ic name={allowDownloads ? "download" : "lock"} />
        <span>
          {allowDownloads
            ? "Downloads are on for this course: learners can download these files."
            : "Downloads are off for this course: learners read PDFs here and cannot download them. Other files you upload stay with you."}{" "}
          <Link href={`/educator/${slug}?tab=access`}>Change</Link>
        </span>
      </p>
      {files.length ? (
        <ul className="le-files">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <Ic name={f.path ? "download" : "external"} />
              <span>{f.name}</span>
              {isPdf(f) ? (
                <label className="le-show">
                  <input
                    type="checkbox"
                    checked={Boolean(f.show)}
                    onChange={(e) => setFiles(files.map((x, j) => (j === i ? { ...x, show: e.target.checked } : x)))}
                  />
                  Show in the lesson
                </label>
              ) : null}
              <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>
                <Ic name="x" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="le-files-add">
        <label className={`btn btn-ghost btn-sm ${busy ? "disabled" : ""}`}>
          <Ic name="plus" />
          {busy ? "Uploading" : "Upload a file"}
          <input type="file" hidden onChange={upload} disabled={busy} />
        </label>
        <span className="muted small">or add a link</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Its name" />
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            if (!/^https?:\/\//.test(link)) return setError("A link starts with https://");
            const added: Attachment = { name: name.trim() || link, url: link.trim() };
            setFiles([...files, isPdf(added) ? { ...added, show: true } : added]);
            setLink("");
            setName("");
            setError(null);
          }}
        >
          Add link
        </button>
      </div>
      {error ? <span className="hint" style={{ color: "#B5442E" }}>{error}</span> : null}
    </div>
  );
}

// ------------------------------------------------------------ quiz editor

type Q = { prompt: string; options: string[]; answer: number; explain: string };

export function QuizEditor({ lessonId, slug, initial }: { lessonId: string; slug: string; initial: Q[] }) {
  const [qs, setQs] = useState<Q[]>(initial.length ? initial : [{ prompt: "", options: ["", ""], answer: 0, explain: "" }]);
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ error?: string; done?: boolean }>({});

  const edit = (i: number, patch: Partial<Q>) => setQs(qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));

  return (
    <div className="qz-edit">
      <div className="le-files-head">
        <b>Questions</b>
        <small>Learners see the question and the answers. Which is right, and why, shows only after they answer.</small>
      </div>
      {qs.map((q, i) => (
        <div className="qz-q" key={i}>
          <div className="qz-q-head">
            <span className="qz-n">{i + 1}</span>
            <input value={q.prompt} onChange={(e) => edit(i, { prompt: e.target.value })} placeholder="The question" />
            <button type="button" className="cb-arrow" disabled={i === 0} onClick={() => { const n = [...qs]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setQs(n); }} aria-label="Move up"><Ic name="chevd" /></button>
            <button type="button" className="cb-arrow down" disabled={i === qs.length - 1} onClick={() => { const n = [...qs]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setQs(n); }} aria-label="Move down"><Ic name="chevd" /></button>
            <button type="button" className="cb-arrow" onClick={() => setQs(qs.filter((_, j) => j !== i))} aria-label="Remove question"><Ic name="trash" /></button>
          </div>
          <div className="qz-opts">
            {q.options.map((o, oi) => (
              <label key={oi} className={`qz-opt ${q.answer === oi ? "right" : ""}`}>
                <input type="radio" name={`answer-${i}`} checked={q.answer === oi} onChange={() => edit(i, { answer: oi })} aria-label="The right answer" />
                <input
                  value={o}
                  onChange={(e) => edit(i, { options: q.options.map((x, k) => (k === oi ? e.target.value : x)) })}
                  placeholder={`Answer ${oi + 1}`}
                />
                {q.options.length > 2 ? (
                  <button
                    type="button"
                    onClick={() =>
                      edit(i, {
                        options: q.options.filter((_, k) => k !== oi),
                        answer: q.answer === oi ? 0 : q.answer > oi ? q.answer - 1 : q.answer,
                      })
                    }
                    aria-label="Remove answer"
                  >
                    <Ic name="x" />
                  </button>
                ) : null}
              </label>
            ))}
            {q.options.length < 6 ? (
              <button type="button" className="qz-more" onClick={() => edit(i, { options: [...q.options, ""] })}>
                <Ic name="plus" /> Another answer
              </button>
            ) : null}
          </div>
          <input className="qz-why" value={q.explain} onChange={(e) => edit(i, { explain: e.target.value })} placeholder="Why that is the answer. Shown after they answer. Optional." />
        </div>
      ))}
      <div className="qz-foot">
        <button type="button" className="btn btn-ghost" onClick={() => setQs([...qs, { prompt: "", options: ["", ""], answer: 0, explain: "" }])}>
          <Ic name="plus" /> Add a question
        </button>
        <span className="spacer" />
        {note.error ? <span className="flag hold" style={{ margin: 0 }}>{note.error}</span> : null}
        {note.done && !pending ? <span className="flag ok" style={{ margin: 0 }}>Questions saved.</span> : null}
        <button
          type="button"
          className="btn btn-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setNote({});
              setNote(await saveQuiz(lessonId, slug, qs));
            })
          }
        >
          {pending ? "Saving" : "Save questions"}
        </button>
      </div>
    </div>
  );
}

// ----------------------------------------------------------- live session

export function SessionForm({ courseId, slug }: { courseId: string; slug: string }) {
  const [state, action, pending] = useActionState<EducatorState, FormData>(addSession, {});
  return (
    <form
      action={action}
      className="panel"
      onSubmit={(e) => {
        // The times are typed in the educator's own clock; this says
        // which one, so they are stored correctly.
        const tz = e.currentTarget.elements.namedItem("tz") as HTMLInputElement | null;
        if (tz) tz.value = String(new Date().getTimezoneOffset());
      }}
    >
      <h3>Add a session</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="tz" defaultValue="0" />
      <label className="field">
        <span>Title</span>
        <input name="title" placeholder="Session 1: your price list" />
      </label>
      <div className="g2">
        <label className="field">
          <span>Starts, your time</span>
          <input name="starts_at" type="datetime-local" required />
        </label>
        <label className="field">
          <span>Ends</span>
          <input name="ends_at" type="datetime-local" />
        </label>
      </div>
      <label className="field">
        <span>Joining link</span>
        <input name="join_url" placeholder="https:// a Zoom, Meet or Live room link" />
        <span className="hint">Only learners who started the course see it, and only you can change it.</span>
      </label>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Adding" : "Add session"}
      </button>
    </form>
  );
}

export function DeleteLessonForm({ id, slug }: { id: string; slug: string }) {
  return (
    <form action={deleteLesson} onSubmit={(e) => { if (!confirm("Delete this lesson? Learners' progress on it goes too.")) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="slug" value={slug} />
      <button className="btn btn-ghost btn-sm cb-danger-btn" type="submit">
        <Ic name="trash" />
        Delete this lesson
      </button>
    </form>
  );
}
