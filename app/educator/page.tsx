import { AddPanel } from "@/components/edit-row";
import { Empty } from "@/components/empty";
import { WorkspaceShell, PageHead } from "@/components/workspace-shell";
import { Stat } from "@/components/admin-bits";
import { Ic } from "@/components/icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { Lock } from "@/components/lock";
import { CreateCourseForm } from "./forms";

export const metadata = { title: "Educator, ExpatPreneurs Global" };

export default async function EducatorPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const member = await requireMember("/educator");
  const supabase = await createClient();

  const [{ data: courses }, { data: roles }] = await Promise.all([
    supabase
      .from("courses")
      .select("*")
      .eq("educator_id", member.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("member_roles")
      .select("role")
      .eq("profile_id", member.id)
      .is("ended_at", null),
  ]);

  const isEducator = (roles ?? []).some((r) =>
    ["educator", "global_admin"].includes(r.role)
  );

  // Real figures rather than placeholders: how many people are taking
  // these courses, and what has been bought this month.
  const courseIds = (courses ?? []).map((c) => c.id);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [{ count: learners }, { count: sales }] = courseIds.length
    ? await Promise.all([
        supabase
          .from("enrolments")
          .select("course_id", { count: "exact", head: true })
          .in("course_id", courseIds),
        supabase
          .from("course_purchases")
          .select("id", { count: "exact", head: true })
          .in("course_id", courseIds)
          .eq("status", "paid")
          .gte("created_at", monthStart.toISOString()),
      ])
    : [{ count: 0 }, { count: 0 }];

  return (
    <WorkspaceShell kind="edu">
        <PageHead
          title="Your teaching"
          sub="Teach the thing you actually did. Short beats thorough."
          actions={
            isEducator ? (
              <AddPanel label="New course">
                <CreateCourseForm />
              </AddPanel>
            ) : null
          }
        />

        {done ? (
          <div className="flag ok">
            <Ic name="check" />
            <span>Saved.</span>
          </div>
        ) : null}

        {!isEducator ? (
          <div className="flag hold" style={{ marginBottom: 16 }}>
            <Ic name="info" />
            <span>
              Courses are written by Educators. Ask the Global team about the
              role; until you hold it, saving is refused.
            </span>
          </div>
        ) : null}

        <div className="g3 g4">
          <Stat
            label="Courses"
            value={(courses ?? []).length}
            note="Written by you"
          />
          <Stat
            label="Published"
            value={
              (courses ?? []).filter(
                (c) => c.status === "published" && c.review === "approved"
              ).length
            }
            note="Live in Learning"
          />
          <Stat
            label="Learners"
            value={learners ?? 0}
            note="All time"
            href="/educator/learners"
          />
          <Stat
            label="Sales"
            value={sales ?? 0}
            note="This month"
            href="/educator/sales"
          />
        </div>

        <section className="sec">
          <div className={isEducator ? "" : "gside"}>
            <div className="stack">
              {(courses ?? []).length === 0 ? (
                <Empty line="Nothing yet." />
              ) : (
                <div className="cb-courses">
                {(courses ?? []).map((course) => {
                  const state =
                    course.status === "published"
                      ? course.review === "approved"
                        ? ["on", "Published"]
                        : course.review === "refused"
                          ? ["off", "Not approved"]
                          : ["re-wait", "Waiting to be read"]
                      : course.status === "retired"
                        ? ["off", "Retired"]
                        : ["off", "Draft"];
                  return (
                    <Link className="cb-ccard" key={course.id} href={`/educator/${course.slug}`}>
                      <span
                        className="cb-ccard-cover"
                        style={course.cover_url ? { backgroundImage: `url('${String(course.cover_url).replace(/'/g, "%27")}')` } : undefined}
                      >
                        {course.cover_url ? null : <Ic name="book" />}
                      </span>
                      <span className="cb-ccard-b">
                        <span className={`ed-status ${state[0]}`}>{state[1]}</span>
                        <b>{course.title}</b>
                        {course.summary ? <small>{course.summary}</small> : null}
                        <em>
                          {course.format === "live" ? "Live" : "Recorded"} · Open the builder
                          <Ic name="arrowr" />
                        </em>
                      </span>
                    </Link>
                  );
                })}                </div>
              )}
            </div>
            {isEducator ? null : (
              <Lock note="">
                Courses are written by Educators. The Global team gives out the
                role.
              </Lock>
            )}
          </div>
        </section>
      </WorkspaceShell>
  );
}