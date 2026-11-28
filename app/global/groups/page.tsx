import { createClient } from "@/lib/supabase/server";
import { GroupForm, PodForm } from "./forms";
import { PageTop, Monogram } from "@/components/tile";
import { EditList, EditRow, AddPanel } from "@/components/edit-row";
import { Ic } from "@/components/icon";

export const metadata = { title: "Groups and Pods, Global" };

export default async function GlobalGroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const supabase = await createClient();

  const [{ data: groups }, { data: pods }, { data: people }, { data: villages }] =
    await Promise.all([
      // whatsapp_url lives behind group_rooms and pod_rooms now. The
      // Global team is admitted to both, so the forms still pre-fill.
      supabase
        .from("industry_groups")
        .select("id, slug, name, industry, description, lead_id, status, cover_url, created_at, updated_at")
        .order("name"),
      supabase
        .from("pods")
        .select("id, slug, name, purpose, village_id, lead_id, capacity, cadence, status, created_at, updated_at")
        .order("name"),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("status", "active")
        .order("full_name")
        .limit(300),
      supabase.from("villages").select("id, name").order("name"),
    ]);

  // The links themselves, which only the two views serve.
  const [{ data: groupRooms }, { data: podRooms }] = await Promise.all([
    supabase.from("group_rooms").select("id, whatsapp_url"),
    supabase.from("pod_rooms").select("id, whatsapp_url"),
  ]);

  const groupLink = new Map(
    (groupRooms ?? []).map((r) => [r.id, r.whatsapp_url as string | null])
  );
  const podLink = new Map(
    (podRooms ?? []).map((r) => [r.id, r.whatsapp_url as string | null])
  );

  const groupsWithLinks = (groups ?? []).map((g) => ({
    ...g,
    whatsapp_url: groupLink.get(g.id) ?? null,
  }));
  const podsWithLinks = (pods ?? []).map((p) => ({
    ...p,
    whatsapp_url: podLink.get(p.id) ?? null,
  }));

  return (
    <main className="wrap">
      <PageTop
        title="Groups and Pods"
        lead="Industry Groups gather a trade across every Village. Pods are small and meet on a rhythm."
      />
      {done ? <div className="flag ok" style={{ marginBottom: 16 }}>Saved.</div> : null}

      <section className="sec">
        <div className="sechead">
          <h2>Industry Groups</h2>
          <AddPanel label="New group">
            <GroupForm people={people ?? []} />
          </AddPanel>
        </div>
        {groupsWithLinks.length === 0 ? (
          <div className="tiles-empty">
            <Ic name="users" />
            <div>None yet.</div>
          </div>
        ) : (
          <EditList>
            {groupsWithLinks.map((group) => (
              <EditRow
                key={group.id}
                mark={<Monogram name={group.name} />}
                title={group.name}
                meta={group.industry ?? undefined}
                status={
                  <span className={`ed-status ${group.status === "open" ? "on" : "off"}`}>
                    {group.status === "open" ? "Open" : group.status ?? "Closed"}
                  </span>
                }
              >
                <GroupForm people={people ?? []} group={group} />
              </EditRow>
            ))}
          </EditList>
        )}
      </section>

      <section className="sec">
        <div className="sechead">
          <h2>Pods</h2>
          <AddPanel label="New Pod">
            <PodForm people={people ?? []} villages={villages ?? []} />
          </AddPanel>
        </div>
        {podsWithLinks.length === 0 ? (
          <div className="tiles-empty">
            <Ic name="users" />
            <div>None yet.</div>
          </div>
        ) : (
          <EditList>
            {podsWithLinks.map((pod) => (
              <EditRow
                key={pod.id}
                mark={<Monogram name={pod.name} />}
                title={pod.name}
                meta={pod.cadence ? `Meets ${pod.cadence}` : undefined}
                status={
                  <span className={`ed-status ${pod.status === "open" ? "on" : "off"}`}>
                    {pod.status ?? ""}
                  </span>
                }
              >
                <PodForm people={people ?? []} villages={villages ?? []} pod={pod} />
              </EditRow>
            ))}
          </EditList>
        )}
      </section>
    </main>
  );
}