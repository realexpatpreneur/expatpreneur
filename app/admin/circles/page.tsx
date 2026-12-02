import { bannerStyle, circleBanner } from "@/lib/banner";
import { Flag } from "@/components/admin-bits";
import { PageTop } from "@/components/tile";
import { AddPanel } from "@/components/edit-row";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { CircleForm } from "../members/forms";

export const metadata = { title: "Circles, Admin" };

export default async function AdminCirclesPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const admin = await requireAdmin();
  const supabase = await createClient();

  const [{ data: circles }, { data: capacity }, { data: villages }] =
    await Promise.all([
      supabase.from("circle_rooms").select("*").order("name"),
      supabase.from("circle_capacity").select("circle_id, members, places_left"),
      supabase.from("villages").select("id, name").neq("status", "archived").order("name"),
    ]);

  const mine = (circles ?? []).filter(
    (c) => admin.isGlobal || admin.villageIds.includes(c.village_id)
  );
  const myVillages = (villages ?? []).filter(
    (v) => admin.isGlobal || admin.villageIds.includes(v.id)
  );
  const villageOf = (id: string) => villages?.find((v) => v.id === id)?.name ?? "";
  // Who hosts each Circle. The Global team names hosts, from Members and
  // roles; this shows who it is.
  const hostIds = [...new Set(mine.map((c) => c.host_id).filter(Boolean))] as string[];
  const { data: hosts } = hostIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", hostIds)
    : { data: [] as { id: string; full_name: string }[] };
  const hostOf = (id: string | null) => (hosts ?? []).find((h) => h.id === id)?.full_name ?? null;
  const countFor = (id: string) =>
    capacity?.find((c) => c.circle_id === id) ?? { members: 0, places_left: 50 };

  return (
    <>
      <PageTop
        title="Circles"
        lead="Fifty members each. When one fills, open the next."
        action={
          <AddPanel label="Open a Circle">
            <CircleForm villages={myVillages} />
          </AddPanel>
        }
      />
      {done ? <Flag ok>Saved.</Flag> : null}

      {mine.length === 0 ? (
        <div className="tiles-empty">
          <Ic name="rings" />
          <div>No Circles yet. Open the first one.</div>
        </div>
      ) : (
        <div className="cc-grid">
          {mine.map((circle) => {
            const counts = countFor(circle.id);
            const members = counts.members ?? 0;
            const max = members + (counts.places_left ?? 0);
            const pct = max ? Math.round((members / max) * 100) : 0;
            const full = counts.places_left <= 5;
            return (
              <article className="cc" key={circle.id}>
                <div
                  className="cc-banner"
                  style={bannerStyle(circleBanner(circle.id, circle.cover_url))}
                >
                  <span className={`cc-state ${full ? "full" : ""}`}>{circle.status}</span>
                  <b>{circle.name}</b>
                  <span>{villageOf(circle.village_id)}</span>
                </div>
                <div className="cc-body">
                  <div className="cc-count">
                    <span>
                      <b>{members}</b> of {max} members
                    </span>
                    <span className={full ? "cc-warn" : ""}>{counts.places_left} places left</span>
                  </div>
                  <div className="cc-bar" aria-hidden="true">
                    <i style={{ width: `${Math.max(pct, members ? 3 : 0)}%` }} />
                  </div>
                  <div className="cc-foot">
                    <span className={`ed-status ${circle.host_id ? "on" : "off"}`}>
                      {hostOf(circle.host_id) ? `Hosted by ${hostOf(circle.host_id)}` : "No host yet. The Global team names one"}
                    </span>
                    <span className={`ed-status ${circle.whatsapp_url ? "on" : "off"}`}>
                      {circle.whatsapp_url ? "WhatsApp group linked" : "No WhatsApp group yet"}
                    </span>
                  </div>
                </div>
                <details className="cc-edit">
                  <summary>
                    <Ic name="edit" />
                    Edit this Circle
                    <Ic name="chevd" />
                  </summary>
                  <div className="ed-body">
                    <CircleForm villages={myVillages} circle={circle} />
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}