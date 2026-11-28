import { EditList, EditRow, AddPanel } from "@/components/edit-row";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PathwayForm, StepForm } from "../forms";
import { Crumbs } from "@/components/crumbs";

export default async function GlobalPathwayPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { slug } = await params;
  const { done } = await searchParams;
  const supabase = await createClient();

  const { data: pathway } = await supabase
    .from("market_pathways")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!pathway) notFound();

  const [{ data: steps }, { data: followers }] = await Promise.all([
    supabase
      .from("pathway_steps")
      .select("*")
      .eq("pathway_id", pathway.id)
      .order("position"),
    supabase
      .from("pathway_followers")
      .select("profile_id, note, started_at")
      .eq("pathway_id", pathway.id),
  ]);

  return (
    <main className="wrap">
      <section className="sec">
        <Crumbs trail={[["Market pathways", "/global/markets"]]} />
        <h1>{pathway.title}</h1>
        <p className="lead">
          {pathway.country}. {(steps ?? []).length} steps.{" "}
          {(followers ?? []).length} members following it.
        </p>
        {done ? <div className="flag ok">Saved.</div> : null}
      </section>

      {(followers ?? []).some((f) => f.note) ? (
        <section className="sec">
          <h2>What they are trying to do</h2>
          <div className="divide">
            {(followers ?? [])
              .filter((f) => f.note)
              .map((follower) => (
                <div className="li linkrow" key={follower.profile_id}>
                  <div>
                    <b>{follower.note}</b>
                  </div>
                </div>
              ))}
          </div>
          <p className="muted small" style={{ marginTop: 12 }}>
            This is the list that tells you which step is missing.
          </p>
        </section>
      ) : null}

      <section className="sec">
        <div className="gside">
          <div className="stack">
            <div className="sechead">
              <h2>Steps</h2>
              <AddPanel label="Add a step">
                <StepForm pathwayId={pathway.id} nextPosition={(steps ?? []).length + 1} />
              </AddPanel>
            </div>
            <EditList>
              {(steps ?? []).map((step) => (
                <EditRow
                  key={step.id}
                  mark={<span className="tile-mark tile-mark-ic tone-mint" style={{ fontSize: 13 }}>{step.position}</span>}
                  title={step.title}
                >
                  <StepForm pathwayId={pathway.id} nextPosition={step.position} step={step} />
                </EditRow>
              ))}
            </EditList>
          </div>
          <PathwayForm pathway={pathway} />
        </div>
      </section>
    </main>
  );
}