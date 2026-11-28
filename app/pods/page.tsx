import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { Tile, Monogram, PageTop } from "@/components/tile";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import { Lock } from "@/components/lock";

export const metadata = { title: "Pods, ExpatPreneurs Global" };

export default async function PodsPage() {
  const member = await requireMember("/pods");
  const supabase = await createClient();

  const [{ data: pods }, { data: sizes }, { data: mine }, { data: villages }] =
    await Promise.all([
      supabase
        .from("pods")
        .select("id, slug, name, purpose, cadence, status, village_id")
        .neq("status", "closed")
        .order("name"),
      supabase.from("pod_sizes").select("pod_id, members, places_left"),
      supabase.from("pod_members").select("pod_id").eq("profile_id", member.id),
      supabase.from("villages").select("id, name"),
    ]);

  const paid = isPaid(member);
  const joined = new Set((mine ?? []).map((p) => p.pod_id));
  const sizeOf = (id: string) =>
    sizes?.find((s) => s.pod_id === id) ?? { members: 0, places_left: 0 };
  const villageName = (id: string | null) =>
    villages?.find((v) => v.id === id)?.name ?? "Every Village";

  return (
    <WorkspaceShell kind="member" nav="/pods">
        <PageTop
          title="Pods"
          lead="A few members who meet on a rhythm and keep each other going."
          action={
            paid ? (
              <Link className="btn btn-primary" href="/pods/propose">
                <Ic name="plus" />
                Propose a Pod
              </Link>
            ) : null
          }
        />
        {paid ? null : (
          <Lock style={{ marginBottom: 20 }}>
            Joining or proposing a Growth Pod is part of Village Membership.
          </Lock>
        )}

        <section className="sec">
          {(pods ?? []).length === 0 ? (
            <div className="tiles-empty">
              <Ic name="users" />
              <div>None forming yet. Whoever proposes a Pod leads it.</div>
            </div>
          ) : (
            <div className="tiles">
              {(pods ?? []).map((pod) => {
                const size = sizeOf(pod.id);
                return (
                  <Tile
                    key={pod.id}
                    href={`/pods/${pod.slug}`}
                    mark={<Monogram name={pod.name} />}
                    kicker={villageName(pod.village_id)}
                    title={pod.name}
                    text={pod.purpose}
                    foot={
                      <>
                        <Ic name="clock" />
                        {`Meets ${pod.cadence}`}
                        {paid ? ` · ${size.places_left} places left` : ""}
                        {joined.has(pod.id) ? " · You are in" : ""}
                      </>
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      </WorkspaceShell>
  );
}