import { WorkspaceShell } from "@/components/workspace-shell";
import { Ic } from "@/components/icon";
import { myRoles } from "@/lib/roles";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";

export const metadata = { title: "Market pathways, ExpatPreneurs Global" };


export default async function MarketsPage() {
  const member = await requireMember("/markets");
  const supabase = await createClient();

  const [{ data: pathways }, { data: following }, { data: villages }] = await Promise.all([
    supabase
      .from("market_pathways")
      .select("id, slug, country, city, title, summary, industry, tier")
      .eq("status", "published")
      .order("country"),
    supabase
      .from("pathway_progress")
      .select("pathway_id, steps, done")
      .eq("profile_id", member.id),
    supabase.from("villages").select("name, city, country, cover_url"),
  ]);

  // A pathway into a city with a Village shows that Village's photograph.
  const photoFor = (city: string | null, country: string) => {
    const lower = (x: string | null | undefined) => (x ?? "").trim().toLowerCase();
    const v =
      (villages ?? []).find((x) => city && (lower(x.city) === lower(city) || lower(x.name) === lower(city))) ??
      (villages ?? []).find((x) => lower(x.country) === lower(country));
    return v?.cover_url ?? null;
  };

  const progressOf = (id: string) =>
    following?.find((f) => f.pathway_id === id);

  return (
    <WorkspaceShell kind="member" nav="/markets">
        <section className="sec">
          <h1>Market pathways</h1>
          <p className="lead">
            The steps into a new country, from members who have done it.
          </p>
          {(await myRoles()).globalAdmin ? (
            <p>
              <Link className="btn btn-primary" href="/global/markets">
                <Ic name="plus" />
                New pathway
              </Link>
            </p>
          ) : null}
        </section>

        <section className="sec">
          {(pathways ?? []).length === 0 ? (
            <div className="panel panel-wash">
              <p className="muted" style={{ margin: 0 }}>
                None published yet.
              </p>
              <Link className="btn btn-ghost" href="/market-exploration">
                Go to Market Exploration
              </Link>
            </div>
          ) : (
            <div className="g3">
              {(pathways ?? []).map((pathway) => {
                const progress = progressOf(pathway.id);
                const locked = pathway.tier === "paid" && !isPaid(member);
                return (
                  <article className="card mk-card" key={pathway.id}>
                    <Link href={`/markets/${pathway.slug}`}>
                      {(() => {
                        const photo = photoFor(pathway.city, pathway.country);
                        return (
                          <div className={`mk-cover${photo ? "" : " mk-drawn"}`}>
                            {photo ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={photo} alt="" />
                            ) : null}
                            <span className="mk-place">
                              <small>{pathway.country}</small>
                              {pathway.city ?? pathway.country}
                            </span>
                          </div>
                        );
                      })()}
                      <div className="mk-body">
                        <div className="kind">
                          {pathway.country}
                          {pathway.industry ? `, ${pathway.industry}` : ""}
                        </div>
                        <h3>{pathway.title}</h3>
                        <p>{pathway.summary}</p>
                        {progress || locked ? (
                          <div className="meta">
                            {progress ? (
                              <span className="chip chip-mint">
                                {progress.done} of {progress.steps} steps
                              </span>
                            ) : (
                              <span className="chip chip-sun">Village Membership</span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </WorkspaceShell>
  );
}