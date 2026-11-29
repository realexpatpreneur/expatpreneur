import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { PublicPage } from "@/components/public-page";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";
import { Prose } from "@/components/prose";
import { LocalTime } from "@/components/local-time";
import { createClient } from "@/lib/supabase/server";
import { whoIsHere, isPaid } from "@/lib/member";
import { requestTime } from "@/lib/now";
import { minutesText, money as fmt, type OutlineLesson, type Session } from "@/lib/course";
import { EnrolButton, ReviewForm } from "../forms";
import { BuyButton, RefundForm } from "../buy";

type CourseRow = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  description?: string | null;
  level: string | null;
  duration: string | null;
  tier: string;
  price_cents: number;
  member_price_cents: number | null;
  currency: string | null;
  public_listing: boolean;
  status: string;
  educator_id?: string | null;
  format?: string | null;
  starts_at?: string | null;
  outcomes?: string[] | null;
  cover_url?: string | null;
  capacity?: number | null;
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("courses").select("title, summary").eq("slug", slug).maybeSingle();
  return { title: data ? `${data.title}, Learning` : "Learning", description: data?.summary ?? undefined };
}

function Stars({ value }: { value: number }) {
  return (
    <span className="cl-stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={value >= n - 0.25 ? "on" : value >= n - 0.75 ? "half" : ""}>
          <Ic name="star" />
        </span>
      ))}
    </span>
  );
}

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ locked?: string }>;
}) {
  const { slug } = await params;
  const { locked: bounced } = await searchParams;
  const member = await whoIsHere();
  const supabase = await createClient();

  // A visitor is granted only some columns, and asking for any other
  // fails the whole query.
  const { data: found } = member
    ? await supabase.from("courses").select("*").eq("slug", slug).maybeSingle()
    : await supabase
        .from("courses")
        .select(
          "id, slug, title, summary, description, level, duration, tier, status, price_cents, member_price_cents, currency, public_listing, format, starts_at, outcomes, cover_url, capacity, educator_id"
        )
        .eq("slug", slug)
        .maybeSingle();
  const course = found as unknown as CourseRow | null;
  if (!course) notFound();
  if (!member && !course.public_listing) notFound();

  const money = (cents: number) => fmt(cents, course.currency ?? "EUR");
  const locked = course.tier === "paid" && (!member || !isPaid(member));
  const priceCents = member ? course.member_price_cents ?? course.price_cents : course.price_cents;

  const [
    { data: outlineRaw },
    { data: modules },
    { data: sessions },
    { data: rating },
    { data: reviews },
    { data: bought },
    { data: enrolment },
    { data: progress },
    { data: educator },
    { data: teaching },
    { data: links },
    { data: teaches },
  ] = await Promise.all([
    supabase.rpc("course_outline", { p_course: course.id }),
    supabase.from("course_modules").select("id, title, summary, position").eq("course_id", course.id).order("position"),
    supabase.from("course_sessions").select("id, course_id, position, title, starts_at, ends_at").eq("course_id", course.id).order("starts_at"),
    supabase.from("course_ratings").select("average, reviews").eq("course_id", course.id).maybeSingle(),
    supabase.rpc("course_review_list", { p_course: course.id }),
    member
      ? supabase.from("course_purchases").select("id, created_at").eq("course_id", course.id).eq("profile_id", member.id).eq("status", "paid").maybeSingle()
      : Promise.resolve({ data: null }),
    member
      ? supabase.from("enrolments").select("started_at, completed_at, last_lesson_id").eq("course_id", course.id).eq("profile_id", member.id).maybeSingle()
      : Promise.resolve({ data: null }),
    member ? supabase.from("lesson_progress").select("lesson_id").eq("profile_id", member.id) : Promise.resolve({ data: [] }),
    member && course.educator_id
      ? supabase.from("profiles").select("id, full_name, headline, avatar_url").eq("id", course.educator_id).maybeSingle()
      : Promise.resolve({ data: null }),
    course.educator_id
      ? supabase.from("educator_profiles").select("headline, about, teaches_in, markets").eq("profile_id", course.educator_id).maybeSingle()
      : Promise.resolve({ data: null }),
    member ? supabase.rpc("course_session_links", { p_course: course.id }) : Promise.resolve({ data: [] }),
    member ? supabase.rpc("teaches_course", { p_course: course.id }) : Promise.resolve({ data: false }),
  ]);

  const paidFor = priceCents === 0 || Boolean(bought);
  const teacher = Boolean(teaches);
  const outline = ((outlineRaw ?? []) as OutlineLesson[]).filter((l) => l.status === "live");
  const mods = modules ?? [];
  const order = [
    ...mods.flatMap((m) => outline.filter((l) => l.module_id === m.id).sort((a, b) => a.pos - b.pos)),
    ...outline.filter((l) => !mods.some((m) => m.id === l.module_id)),
  ];
  const doneIds = new Set((progress ?? []).map((p) => p.lesson_id));
  const done = order.filter((l) => doneIds.has(l.id)).length;
  const pct = order.length ? Math.round((done / order.length) * 100) : 0;
  const minutes = order.reduce((n, l) => n + (l.minutes ?? 0), 0);
  const quizzes = order.filter((l) => l.kind === "quiz").length;
  const previews = order.filter((l) => l.is_preview);
  const resume =
    order.find((l) => l.id === enrolment?.last_lesson_id && !doneIds.has(l.id)) ?? order.find((l) => !doneIds.has(l.id)) ?? order[0];
  const live = course.format === "live";
  const list = (reviews ?? []) as { rating: number; body: string | null; created_at: string; name: string; mine: boolean }[];
  const mine = list.find((r) => r.mine);
  const linkFor = (id: string) => ((links ?? []) as { id: string; join_url: string | null }[]).find((l) => l.id === id)?.join_url;
  const open = Boolean(enrolment) || teacher;
  const upcoming = ((sessions ?? []) as Session[]).filter((s) => new Date(s.ends_at ?? s.starts_at).getTime() > requestTime() - 3 * 3600e3);

  // ------------------------------------------------------- the action box
  const cta = (
    <div className="cl-cta-card">
      {enrolment ? (
        <>
          <div className="cl-prog-head">
            <b>{enrolment.completed_at || (done === order.length && order.length) ? "You finished this" : "Your progress"}</b>
            <span>{pct}%</span>
          </div>
          <div className="cl-prog"><span style={{ width: `${pct}%` }} /></div>
          <small className="muted">
            {done} of {order.length} lessons done
          </small>
          {done === order.length && order.length ? (
            <Link className="btn btn-primary cl-cta" href={`/learning/${slug}/certificate`}>
              <Ic name="star" />
              Your certificate
            </Link>
          ) : resume ? (
            <Link className="btn btn-primary cl-cta" href={`/learning/${slug}/${resume.id}`}>
              {done ? "Continue" : "Start the first lesson"}
              <Ic name="arrowr" />
            </Link>
          ) : null}
          {resume && done && done < order.length ? <small className="muted">Next up: {resume.title}</small> : null}
        </>
      ) : !member ? (
        <>
          <p className="cl-price">{priceCents === 0 ? "Free" : money(priceCents)}</p>
          <small className="muted">
            {priceCents === 0 ? "For members. Requesting an invitation is the way in." : "Anyone can buy it. Members pay the member price."}
          </small>
          {priceCents === 0 ? (
            <Link className="btn btn-primary cl-cta" href="/apply">
              Request an invitation
            </Link>
          ) : (
            <BuyButton slug={slug} label={`Buy it, ${money(priceCents)}`} />
          )}
        </>
      ) : !paidFor ? (
        <>
          <p className="cl-price">{money(priceCents)}</p>
          <small className="muted">
            {course.member_price_cents !== null && course.member_price_cents < course.price_cents
              ? `The member price. Others pay ${money(course.price_cents)}.`
              : "Yours for good once you buy it."}
          </small>
          <BuyButton slug={slug} label="Buy this course" />
        </>
      ) : locked ? (
        <>
          <p className="cl-price">Village Membership</p>
          <small className="muted">This course comes with Village Membership, along with the rest of the network.</small>
          <Link className="btn btn-primary cl-cta" href="/upgrade">
            See Village Membership
          </Link>
        </>
      ) : teacher ? (
        <>
          <p className="cl-price">Your course</p>
          <small className="muted">This is how learners see it.</small>
          <Link className="btn btn-primary cl-cta" href={`/educator/${slug}`}>
            Open the builder
          </Link>
          {course.status === "published" ? (
            <EnrolButton courseId={course.id} slug={slug} first={order[0]?.id ?? null} label="Take it as a learner" />
          ) : null}
        </>
      ) : (
        <>
          <p className="cl-price">{priceCents === 0 ? "Free" : "Yours"}</p>
          <small className="muted">{priceCents === 0 ? "Free for members. Start whenever you like." : "You bought it. Start whenever you like."}</small>
          <EnrolButton courseId={course.id} slug={slug} first={order[0]?.id ?? null} />
        </>
      )}

      <ul className="cl-inc">
        <li><Ic name="book" />{order.length} {order.length === 1 ? "lesson" : "lessons"}{minutes ? `, ${minutesText(minutes)}` : ""}</li>
        {mods.length > 1 ? <li><Ic name="list" />{mods.length} modules</li> : null}
        {quizzes ? <li><Ic name="check" />{quizzes} {quizzes === 1 ? "quiz" : "quizzes"} to check what you learned</li> : null}
        {live ? <li><Ic name="cal" />{(sessions ?? []).length} live {(sessions ?? []).length === 1 ? "session" : "sessions"}</li> : null}
        {course.capacity ? <li><Ic name="users" />{course.capacity} seats</li> : null}
        <li><Ic name="star" />A certificate when you finish</li>
      </ul>

      {bought ? (
        <div className="cl-refund">
          <small className="muted">Not what you expected? Refunds are handled by the Global team.</small>
          <RefundForm purchaseId={bought.id} slug={slug} />
        </div>
      ) : null}
    </div>
  );

  // ------------------------------------------------------------ the page
  const page = (
    <div className="cl">
      {bounced ? (
        <div className="flag hold">
          <Ic name="lock" />
          <span>That lesson opens once you start the course.</span>
        </div>
      ) : null}

      <section className="cl-hero">
        <div className="cl-hero-t">
          <Link className="cl-crumb" href="/learning">
            <Ic name="back" />
            Learning
          </Link>
          <div className="cl-chips">
            <span className={`cl-chip ${live ? "live" : ""}`}>{live ? "Live workshop" : "Recorded course"}</span>
            {course.level && course.level !== "anyone" ? <span className="cl-chip">For people {course.level}</span> : null}
            {course.tier === "paid" ? <span className="cl-chip sun">Village Membership</span> : null}
          </div>
          <h1>{course.title}</h1>
          {course.summary ? <p className="cl-lead">{course.summary}</p> : null}
          <div className="cl-facts">
            {rating?.reviews ? (
              <span className="cl-rating">
                <b>{rating.average}</b>
                <Stars value={Number(rating.average)} />
                <small>({rating.reviews})</small>
              </span>
            ) : null}
            {educator ? (
              <span className="cl-by">
                <Av name={educator.full_name} src={educator.avatar_url ?? null} className="av-sm" />
                {educator.full_name}
              </span>
            ) : null}
            <span><Ic name="book" />{order.length} lessons</span>
            {minutes ? <span><Ic name="clock" />{minutesText(minutes)}</span> : course.duration ? <span><Ic name="clock" />{course.duration}</span> : null}
          </div>
        </div>
        <div className="cl-hero-art">
          {course.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={course.cover_url} alt="" />
          ) : (
            <span className="cl-hero-blank"><Ic name="book" /></span>
          )}
          {previews[0] && !enrolment ? (
            <Link className="cl-preview-btn" href={`/learning/${slug}/${previews[0].id}`}>
              <span><Ic name="play" /></span>
              Preview the course
            </Link>
          ) : null}
        </div>
      </section>

      <div className="cl-grid">
        <main className="cl-main">
          <div className="cl-mobile-cta">{cta}</div>

          {(course.outcomes ?? []).length ? (
            <section className="cl-box">
              <h2>What you will learn</h2>
              <ul className="cl-outcomes">
                {(course.outcomes as string[]).map((o) => (
                  <li key={o}>
                    <Ic name="check" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {live && (sessions ?? []).length ? (
            <section className="cl-sec">
              <h2>Live sessions</h2>
              <ol className="cl-sessions">
                {((sessions ?? []) as Session[]).map((s, i) => {
                  const url = linkFor(s.id);
                  const soon = upcoming.some((u) => u.id === s.id);
                  return (
                    <li key={s.id} className={soon ? "" : "past"}>
                      <span className="cl-date">
                        <b>{new Date(s.starts_at).getUTCDate()}</b>
                        <small>{new Date(s.starts_at).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}</small>
                      </span>
                      <span className="cl-session-t">
                        <b>{s.title || `Session ${i + 1}`}</b>
                        <small><LocalTime iso={s.starts_at} end={s.ends_at} /></small>
                      </span>
                      {open && url && soon ? (
                        <a className="btn btn-primary btn-sm" href={url} target="_blank" rel="noreferrer">
                          Join
                        </a>
                      ) : !soon ? (
                        <span className="muted small">Done</span>
                      ) : (
                        <span className="muted small">{open ? "Link to come" : "Link for learners"}</span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}

          <section className="cl-sec">
            <div className="cl-sec-head">
              <h2>Course content</h2>
              <small>
                {mods.length} {mods.length === 1 ? "module" : "modules"} · {order.length} lessons
                {minutes ? ` · ${minutesText(minutes)}` : ""}
              </small>
            </div>
            {order.length === 0 ? (
              <p className="muted">Still being written.</p>
            ) : (
              <div className="cl-curr">
                {mods.map((m, mi) => {
                  const ls = order.filter((l) => l.module_id === m.id);
                  if (!ls.length) return null;
                  const mDone = ls.filter((l) => doneIds.has(l.id)).length;
                  const mMin = ls.reduce((n, l) => n + (l.minutes ?? 0), 0);
                  return (
                    <details className="cl-mod" key={m.id} open={mi === 0 || ls.some((l) => l.id === resume?.id && Boolean(enrolment))}>
                      <summary>
                        <span className="cl-mod-n">{mi + 1}</span>
                        <span className="cl-mod-t">
                          <b>{m.title}</b>
                          <small>
                            {ls.length} {ls.length === 1 ? "lesson" : "lessons"}
                            {mMin ? ` · ${minutesText(mMin)}` : ""}
                            {enrolment ? ` · ${mDone} done` : ""}
                          </small>
                        </span>
                        <Ic name="chevd" />
                      </summary>
                      {m.summary ? <p className="cl-mod-sum">{m.summary}</p> : null}
                      <ol>
                        {ls.map((l) => {
                          const can = open || l.is_preview;
                          const row = (
                            <>
                              <span className={`cl-l-ic ${doneIds.has(l.id) ? "is-done" : ""}`}>
                                <Ic name={doneIds.has(l.id) ? "check" : l.kind === "quiz" ? "check" : l.has_video ? "play" : "book"} />
                              </span>
                              <span className="cl-l-t">{l.title}</span>
                              {l.is_preview && !open ? <span className="cb-tag preview">Preview</span> : null}
                              {l.kind === "quiz" ? <span className="cl-l-k">Quiz</span> : null}
                              <span className="cl-l-m">{l.minutes ? `${l.minutes} min` : ""}</span>
                              {can ? null : <Ic name="lock" />}
                            </>
                          );
                          return (
                            <li key={l.id}>
                              {can ? <Link href={`/learning/${slug}/${l.id}`}>{row}</Link> : <span>{row}</span>}
                            </li>
                          );
                        })}
                      </ol>
                    </details>
                  );
                })}
              </div>
            )}
          </section>

          {course.description ? (
            <section className="cl-sec">
              <h2>About the course</h2>
              <Prose text={course.description} />
            </section>
          ) : null}

          {educator || teaching ? (
            <section className="cl-sec">
              <h2>Your educator</h2>
              <div className="cl-edu">
                {educator ? <Av name={educator.full_name} src={educator.avatar_url ?? null} /> : null}
                <div>
                  {educator ? (
                    <Link href={`/members/${educator.id}`}>
                      <b>{educator.full_name}</b>
                    </Link>
                  ) : null}
                  {teaching?.headline || educator?.headline ? <small>{teaching?.headline ?? educator?.headline}</small> : null}
                  {teaching?.about ? <p>{teaching.about}</p> : null}
                  {(teaching?.markets ?? []).length ? <small>Knows {(teaching?.markets ?? []).join(", ")}</small> : null}
                </div>
              </div>
            </section>
          ) : null}

          <section className="cl-sec">
            <div className="cl-sec-head">
              <h2>Reviews</h2>
              {rating?.reviews ? (
                <span className="cl-rating">
                  <b>{rating.average}</b>
                  <Stars value={Number(rating.average)} />
                  <small>
                    {rating.reviews} {rating.reviews === 1 ? "review" : "reviews"}
                  </small>
                </span>
              ) : null}
            </div>
            {enrolment ? <ReviewForm courseId={course.id} slug={slug} mine={mine ? { rating: mine.rating, body: mine.body } : null} /> : null}
            {list.filter((r) => !r.mine || !enrolment).length === 0 && !enrolment ? (
              <p className="muted">No reviews yet. People who take it can leave one.</p>
            ) : (
              <ul className="cl-reviews">
                {list
                  .filter((r) => !r.mine)
                  .map((r, i) => (
                    <li key={i}>
                      <div className="cl-rv-head">
                        <Av name={r.name} className="av-sm" />
                        <b>{r.name}</b>
                        <Stars value={r.rating} />
                        <small>{new Date(r.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</small>
                      </div>
                      {r.body ? <p>{r.body}</p> : null}
                    </li>
                  ))}
              </ul>
            )}
          </section>
        </main>

        <aside className="cl-side">{cta}</aside>
      </div>
    </div>
  );

  return member ? (
    <WorkspaceShell kind="member" nav="/learning">
      {page}
    </WorkspaceShell>
  ) : (
    <PublicPage active="/learning">
      <div className="cl-public">{page}</div>
    </PublicPage>
  );
}
