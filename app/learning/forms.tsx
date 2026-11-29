"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { enrol, markLesson, submitQuiz, saveReview, type LearningState, type QuizResult } from "./actions";
import { Ic } from "@/components/icon";

export function EnrolButton({
  courseId,
  slug,
  first,
  label = "Start the course",
}: {
  courseId: string;
  slug: string;
  first?: string | null;
  label?: string;
}) {
  const [state, action, pending] = useActionState<LearningState, FormData>(enrol, {});

  if (state.done === "enrolled") {
    return <div className="flag ok">You are in. Start with the first lesson.</div>;
  }

  return (
    <form action={action}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="slug" value={slug} />
      {first ? <input type="hidden" name="first" value={first} /> : null}
      <button className="btn btn-primary cl-cta" type="submit" disabled={pending}>
        {pending ? "Starting" : label}
        <Ic name="arrowr" />
      </button>
    </form>
  );
}

// The old button, kept for any page still using it.
export function LessonDone({ lessonId, courseId, slug, done }: { lessonId: string; courseId: string; slug: string; done: boolean }) {
  const [, action, pending] = useActionState<LearningState, FormData>(markLesson, {});
  return (
    <form action={action}>
      <input type="hidden" name="lesson_id" value={lessonId} />
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="done" value={done ? "1" : "0"} />
      <button className={`btn ${done ? "btn-mint" : "btn-primary"}`} type="submit" disabled={pending}>
        {pending ? "Saving" : done ? "Done" : "Mark as done"}
      </button>
    </form>
  );
}

// ------------------------------------------------------------------ quiz

export function QuizTaker({
  lessonId,
  courseId,
  slug,
  questions,
  passPercent,
  passedBefore,
  next,
  canTake,
}: {
  lessonId: string;
  courseId: string;
  slug: string;
  questions: { id: string; prompt: string; options: string[] }[];
  passPercent: number;
  passedBefore: boolean;
  next: string | null;
  canTake: boolean;
}) {
  const [answers, setAnswers] = useState<number[]>(questions.map(() => -1));
  const [result, setResult] = useState<QuizResult | null>(null);
  const [pending, start] = useTransition();

  if (!questions.length) {
    return <div className="empty"><p>The questions for this quiz are still being written.</p></div>;
  }

  const answered = answers.filter((a) => a >= 0).length;

  return (
    <div className="qz">
      {passedBefore && !result ? (
        <div className="flag ok">
          <Ic name="check" />
          <span>You passed this quiz. You can take it again whenever you like.</span>
        </div>
      ) : null}

      {questions.map((q, i) => {
        const r = result?.results[i];
        return (
          <fieldset key={q.id} className={`qz-card ${r ? (r.correct ? "right" : "wrong") : ""}`} disabled={Boolean(result) || pending}>
            <legend>
              <span className="qz-n">{i + 1}</span>
              {q.prompt}
            </legend>
            <div className="qz-choices">
              {q.options.map((o, oi) => {
                const chosen = answers[i] === oi;
                const isAnswer = r && r.answer === oi;
                return (
                  <label
                    key={oi}
                    className={`qz-choice ${chosen ? "on" : ""} ${r ? (isAnswer ? "is-answer" : chosen ? "is-wrong" : "") : ""}`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={chosen}
                      onChange={() => setAnswers(answers.map((a, j) => (j === i ? oi : a)))}
                    />
                    <span className="qz-dot" aria-hidden="true" />
                    <span>{o}</span>
                    {r && isAnswer ? <Ic name="check" /> : null}
                  </label>
                );
              })}
            </div>
            {r && r.explain ? <p className="qz-explain">{r.explain}</p> : null}
          </fieldset>
        );
      })}

      {result ? (
        <div className={`qz-result ${result.passed ? "pass" : "fail"}`}>
          {result.error ? (
            <p>{result.error}</p>
          ) : (
            <>
              <div className="qz-score">
                <b>
                  {result.score} of {result.total}
                </b>
                <span>{Math.round((result.score / Math.max(1, result.total)) * 100)}%</span>
              </div>
              <p>
                {result.passed
                  ? result.certificate
                    ? "Passed, and that finishes the course. Your certificate is ready."
                    : "Passed. This quiz counts as done."
                  : `Not quite. You need ${result.pass_percent}% to pass. Read the explanations and try again.`}
              </p>
              <div className="qz-do">
                {result.passed ? (
                  result.certificate ? (
                    <Link className="btn btn-primary" href={`/learning/${slug}/certificate?new=1`}>
                      See your certificate
                    </Link>
                  ) : next ? (
                    <Link className="btn btn-primary" href={`/learning/${slug}/${next}`}>
                      Next lesson
                      <Ic name="arrowr" />
                    </Link>
                  ) : (
                    <Link className="btn btn-primary" href={`/learning/${slug}`}>
                      Back to the course
                    </Link>
                  )
                ) : null}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setResult(null);
                    setAnswers(questions.map(() => -1));
                  }}
                >
                  Try again
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="qz-submit">
          <span className="muted small">
            {answered} of {questions.length} answered. Pass mark {passPercent}%.
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canTake || pending || answered < questions.length}
            onClick={() =>
              start(async () => {
                setResult(await submitQuiz(lessonId, courseId, slug, answers));
              })
            }
          >
            {pending ? "Marking" : canTake ? "Check my answers" : "Start the course to take it"}
          </button>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------------------- reviews

export function ReviewForm({
  courseId,
  slug,
  mine,
}: {
  courseId: string;
  slug: string;
  mine?: { rating: number; body: string | null } | null;
}) {
  const [state, action, pending] = useActionState<LearningState, FormData>(saveReview, {});
  const [stars, setStars] = useState(mine?.rating ?? 0);
  const [hover, setHover] = useState(0);
  return (
    <form action={action} className="rv-form">
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rating" value={stars} />
      <b>{mine ? "Your review" : "How was it?"}</b>
      <div className="rv-stars" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={(hover || stars) >= n ? "on" : ""}
            onMouseEnter={() => setHover(n)}
            onClick={() => setStars(n)}
            aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
          >
            <Ic name="star" />
          </button>
        ))}
      </div>
      <textarea name="body" rows={3} defaultValue={mine?.body ?? ""} placeholder="What was useful, and who should take it. Optional." />
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done && !pending ? <div className="flag ok">Thank you. It is on the course page.</div> : null}
      <button className="btn btn-primary btn-sm" type="submit" disabled={pending || !stars}>
        {pending ? "Saving" : mine ? "Update review" : "Post review"}
      </button>
    </form>
  );
}

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      <Ic name="share" />
      {copied ? "Link copied" : "Copy the link"}
    </button>
  );
}

export function PrintButton() {
  return (
    <button type="button" className="btn btn-primary" onClick={() => window.print()}>
      <Ic name="download" />
      Save as PDF or print
    </button>
  );
}
