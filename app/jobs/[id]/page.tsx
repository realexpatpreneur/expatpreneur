import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid, timeAgo } from "@/lib/member";
import { CloseJobForm } from "../../businesses/forms";
import { Crumbs } from "@/components/crumbs";
import { KindMark } from "@/components/tile";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";

const kindLabel: Record<string, string> = {
  job: "Hiring",
  freelance: "Freelance",
  partner: "Partner",
};

const KIND_MARK: Record<string, { icon: string; tone: "blue" | "sun" | "mint" }> = {
  job: { icon: "briefcase", tone: "blue" },
  freelance: { icon: "edit", tone: "sun" },
  partner: { icon: "hand", tone: "mint" },
};

export default async function JobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = await requireMember("/jobs");
  const supabase = await createClient();

  const { data: job } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!job) notFound();

  const [{ data: poster }, { data: business }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, headline, village_id, avatar_url")
      .eq("id", job.poster_id)
      .maybeSingle(),
    job.business_id
      ? supabase
          .from("businesses")
          .select("name, slug")
          .eq("id", job.business_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const mine = job.poster_id === member.id;
  const sameVillage = poster?.village_id === member.village_id;
  const canReach = mine || sameVillage || isPaid(member);

  const mark = KIND_MARK[job.kind] ?? KIND_MARK.job;
  const first = poster?.full_name.split(" ")[0] ?? "them";

  return (
    <WorkspaceShell kind="member" nav="/jobs">
      <Crumbs trail={[["Jobs and freelance", "/jobs"], [job.title]]} />

      <header className="jx-head">
        <KindMark icon={mark.icon} tone={mark.tone} />
        <div className="jx-head-t">
          <div className="jx-tags">
            <span className="chip chip-blue">{kindLabel[job.kind] ?? job.kind}</span>
            {job.remote ? <span className="chip">Remote possible</span> : null}
            {job.reach === "all_villages" ? <span className="chip">Every Village</span> : null}
            {job.status !== "open" ? <span className="chip chip-sun">Closed</span> : null}
          </div>
          <h1>{job.title}</h1>
          <p>
            {business?.name ? `${business.name} · ` : ""}
            {job.location ?? "Location not given"} · Posted {timeAgo(job.created_at)}
          </p>
        </div>
      </header>

      <div className="evx-layout">
        <div className="evx-main">
          <div className="evx-facts">
            <div className="evx-fact">
              <span className="evx-fact-ic"><Ic name="tag" /></span>
              <div>
                <small>Pay</small>
                <b>{job.compensation ?? "To be agreed"}</b>
              </div>
            </div>
            <div className="evx-fact">
              <span className="evx-fact-ic"><Ic name="pin" /></span>
              <div>
                <small>Where</small>
                <b>{job.location ?? "Not given"}</b>
                <span>{job.remote ? "Remote possible" : "In person"}</span>
              </div>
            </div>
            {business ? (
              <div className="evx-fact">
                <span className="evx-fact-ic"><Ic name="briefcase" /></span>
                <div>
                  <small>Business</small>
                  <b>
                    <Link href={`/businesses/${business.slug}`}>{business.name}</Link>
                  </b>
                </div>
              </div>
            ) : null}
          </div>

          <section className="evx-about">
            <h2>{job.kind === "freelance" ? "What is on offer" : job.kind === "partner" ? "Who they are looking for" : "The role"}</h2>
            <p>{job.description}</p>
          </section>

          {mine && job.status === "open" ? (
            <section className="evx-panel">
              <h2>When it is done</h2>
              <p className="evx-quiet">Closing it keeps the board honest.</p>
              <div style={{ marginTop: 12 }}>
                <CloseJobForm jobId={job.id} />
              </div>
            </section>
          ) : null}
        </div>

        <aside className="evx-side">
          <div className="evx-reg">
            {poster ? (
              <Link className="jx-who" href={`/members/${poster.id}`}>
                <Av name={poster.full_name} src={poster.avatar_url} className="av-lg" />
                <span>
                  <small>Posted by</small>
                  <b>{poster.full_name}</b>
                  {poster.headline ? <em>{poster.headline}</em> : null}
                </span>
              </Link>
            ) : null}
            <div className="evx-reg-body">
              <h3>Getting in touch</h3>
              {job.apply_note ? <p className="muted">{job.apply_note}</p> : null}
              {mine ? (
                <p className="muted">This is your post.</p>
              ) : canReach && poster ? (
                <Link className="btn btn-primary" href={`/messages/${poster.id}`}>
                  Message {first}
                </Link>
              ) : (
                <>
                  <p className="muted">
                    They are in another Village, so reaching them is part of Village Membership.
                  </p>
                  <Link className="btn btn-ghost" href="/upgrade">
                    See Village Membership
                  </Link>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>
    </WorkspaceShell>
  );
}
