import { AddPanel } from "@/components/edit-row";
import { Empty } from "@/components/empty";
import { createClient } from "@/lib/supabase/server";
import { RoleForm, EndRole } from "../forms";
import { readableDate } from "@/lib/labels";

export default async function GlobalRolesPage() {
  const supabase = await createClient();

  const [{ data: roles }, { data: people }, { data: villages }, { data: pods }, { data: groups }, { data: circles }] =
    await Promise.all([
      supabase
        .from("member_roles")
        .select("id, profile_id, role, scope, scope_id, starts_on, review_on")
        .is("ended_at", null)
        .order("starts_on", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, full_name, village_id")
        .in("status", ["active", "onboarding"])
        .order("full_name")
        .limit(300),
      supabase.from("villages").select("id, name").order("name"),
      supabase.from("pods").select("id, name").order("name"),
      supabase.from("industry_groups").select("id, name").order("name"),
      supabase.from("circles").select("id, name, village_id").neq("status", "closed").order("name"),
    ]);

  const nameOf = (id: string) =>
    people?.find((p) => p.id === id)?.full_name ?? "A member";
  // Where a role applies: a Village, or the Pod or Group it leads.
  const whereOf = (scope: string, id: string | null, role?: string) =>
    scope === "circle"
      ? `Circle: ${circles?.find((c) => c.id === id)?.name ?? "a Circle"}`
      : role === "circle_host"
        ? `${villages?.find((v) => v.id === id)?.name ?? "A"} Village, no Circle chosen. End it and give it again for a Circle`
        : scope === "pod"
      ? `Pod: ${pods?.find((p) => p.id === id)?.name ?? "a Pod"}`
      : scope === "group"
        ? `Industry Group: ${groups?.find((g) => g.id === id)?.name ?? "a Group"}`
        : villages?.find((v) => v.id === id)?.name ?? "Global";

  const label: Record<string, string> = {
    local_admin: "Local Admin",
    global_admin: "Global Admin",
    circle_host: "Circle Host",
    industry_lead: "Industry Lead",
    pod_lead: "Pod Lead",
    educator: "Educator",
    media: "Media",
    tester: "Tester",
  };

  return (
    <main className="wrap">
      <section className="sec">
        <h1>Permissions</h1>
        <p className="lead">
          Who holds what, and until when. Roles are reviewed once a year, not
          held forever.
        </p>
        <AddPanel label="Give a role">
          <RoleForm people={people ?? []} villages={villages ?? []} pods={pods ?? []} groups={groups ?? []} circles={circles ?? []} />
        </AddPanel>
      </section>

      <section className="sec">
        <div>
          <div>
            {(roles ?? []).length === 0 ? (
              <Empty line="Nobody holds a role yet." />
            ) : (
              <div className="divide">
                {(roles ?? []).map((role) => (
                  <div className="li linkrow" key={role.id}>
                    <div>
                      <b>{nameOf(role.profile_id)}</b>
                      <div className="muted small">
                        {label[role.role] ?? role.role}.{" "}
                        {whereOf(role.scope, role.scope_id, role.role)}. Since{" "}
                        {readableDate(role.starts_on)}
                        {role.review_on ? `, review ${readableDate(role.review_on)}` : ""}.
                      </div>
                    </div>
                    <div className="rowmeta">
                      <EndRole roleId={role.id} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </section>
    </main>
  );
}