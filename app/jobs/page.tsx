import { WorkspaceShell } from "@/components/workspace-shell";
import { Tile, KindMark, PageTop } from "@/components/tile";
import { Ic } from "@/components/icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireMember, timeAgo } from "@/lib/member";

export const metadata = { title: "Jobs and freelance, ExpatPreneurs Global" };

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

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string; done?: string }>;
}) {
  const { show = "all", done } = await searchParams;
  const member = await requireMember("/jobs");
  const supabase = await createClient();

  let query = supabase
    .from("jobs")
    .select("id, title, kind, location, remote, compensation, status, created_at, poster_id, reach, village_id, description")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(60);

  if (show === "mine") query = query.eq("poster_id", member.id);
  if (show !== "all" && show !== "mine") query = query.eq("kind", show);

  const { data: jobs } = await query;

  const ids = [...new Set((jobs ?? []).map((j) => j.poster_id))];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, avatar_url").in("id", ids)
    : { data: [] };

  const rows = jobs ?? [];

  return (
    <WorkspaceShell kind="member" nav="/jobs">
      <PageTop
        title="Jobs and freelance"
        lead="Members hiring members, freelancers offering their time, and people looking for a partner."
        action={
          <Link className="btn btn-primary" href="/jobs/new">
            <Ic name="plus" />
            Post something
          </Link>
        }
      />
      {done ? <div className="flag ok" style={{ marginBottom: 20 }}>Posted.</div> : null}

      <div className="ws-tools">
        <div className="filters">
          {(
            [
              ["all", "Everything"],
              ["job", "Hiring"],
              ["freelance", "Freelance"],
              ["partner", "Partners"],
              ["mine", "Mine"],
            ] as [string, string][]
          ).map(([key, label]) => (
            <Link key={key} className={`fchip ${show === key ? "on" : ""}`} href={`/jobs?show=${key}`}>
              {label}
            </Link>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="tiles-empty">
          <Ic name="briefcase" />
          <div>
            Nothing open at the moment. <Link href="/jobs/new">Post the first one</Link>.
          </div>
        </div>
      ) : (
        <div className="tiles">
          {rows.map((job) => {
            const poster = people?.find((p) => p.id === job.poster_id);
            const mark = KIND_MARK[job.kind] ?? KIND_MARK.job;
            const excerpt = (job.description ?? "").replace(/\s+/g, " ").trim();
            return (
              <Tile
                key={job.id}
                href={`/jobs/${job.id}`}
                mark={<KindMark icon={mark.icon} tone={mark.tone} />}
                kicker={
                  <>
                    {kindLabel[job.kind] ?? job.kind}
                    {job.remote ? " · Remote possible" : ""}
                  </>
                }
                title={job.title}
                text={
                  job.compensation
                    ? `${job.compensation}. ${excerpt}`.slice(0, 150)
                    : excerpt.slice(0, 150) || null
                }
                people={poster ? [{ name: poster.full_name, src: poster.avatar_url }] : undefined}
                foot={
                  <>
                    <b style={{ fontWeight: 500, color: "var(--s-ink)" }}>{poster?.full_name ?? "A member"}</b>
                    <span aria-hidden="true">·</span>
                    {job.location ?? (job.reach === "all_villages" ? "Every Village" : "Location not given")}
                    <span aria-hidden="true">·</span>
                    {timeAgo(job.created_at)}
                  </>
                }
              />
            );
          })}
        </div>
      )}
    </WorkspaceShell>
  );
}
