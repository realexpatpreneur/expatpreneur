import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { VillageSettingsForm, ContactGlobalForm } from "./forms";
import { Crumbs } from "@/components/crumbs";
import Link from "next/link";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";

export const metadata = { title: "Village settings, the Local Admin workspace" };

// What is decided by the Global team rather than here, listed on the page
// so a Local Admin is never left wondering.
const decidedByGlobal = [
  "Membership plans and prices",
  "Network nationality ceiling",
  "Brand, domains and official channels",
  "Paid events, sponsors and partnerships",
  "Removing members in contested cases",
];

const TABS = [
  ["village", "Village"],
  ["team", "Local Admins"],
  ["global", "The Global team"],
] as const;

export default async function VillageSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ village?: string; tab?: string }>;
}) {
  const { village: chosen = "", tab = "village" } = await searchParams;
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data: villages } = await supabase
    .from("villages")
    // visitor_places is one of the working numbers a Village keeps, and
    // 0076 took those off the table for everybody. village_settings
    // serves them to the admins of that Village.
    .select("id, slug, name, timezone, summary")
    .in(
      "id",
      admin.villageIds.length
        ? admin.villageIds
        : ["00000000-0000-0000-0000-000000000000"]
    )
    .order("name");

  const { data: villageSettings } = await supabase
    .from("village_settings")
    .select("id, visitor_places");

  const places = new Map(
    (villageSettings ?? []).map((r) => [r.id, (r.visitor_places as number) ?? 6])
  );

  const withPlaces = (villages ?? []).map((v) => ({
    ...v,
    visitor_places: places.get(v.id) ?? 6,
  }));

  // The Local Admins of these Villages, which the prototype lists here.
  const { data: adminRoles } = await supabase
    .from("member_roles")
    .select("profile_id, scope_id")
    .eq("role", "local_admin")
    .is("ended_at", null)
    .in(
      "scope_id",
      admin.villageIds.length
        ? admin.villageIds
        : ["00000000-0000-0000-0000-000000000000"]
    );

  const ids = [...new Set((adminRoles ?? []).map((r) => r.profile_id))];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name").in("id", ids)
    : { data: [] };

  const current = withPlaces.find((v) => v.slug === chosen) ?? withPlaces[0] ?? null;
  const here = (next: Record<string, string>) => {
    const params = new URLSearchParams({
      village: current?.slug ?? "",
      tab,
      ...next,
    });
    if (params.get("tab") === "village") params.delete("tab");
    if (withPlaces.length < 2) params.delete("village");
    const qs = params.toString();
    return `/admin/settings${qs ? `?${qs}` : ""}`;
  };
  const team = (adminRoles ?? []).filter((r) => !current || r.scope_id === current.id);

  return (
    <main className="wrap">
      <section className="sec">
        <Crumbs trail={[["The Local Admin workspace", "/admin/members"], ["Village settings"]]} />
        <h1>Village settings</h1>
        <p className="lead">Brand, money and membership rules sit with the Global team.</p>
      </section>

      {withPlaces.length > 1 ? (
        <div className="ws-tools">
          <div className="filters">
            {withPlaces.map((v) => (
              <Link key={v.id} className={`fchip ${v.id === current?.id ? "on" : ""}`} href={here({ village: v.slug })}>
                {v.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <nav className="tabs set-tabs">
        {TABS.map(([key, label]) => (
          <Link key={key} href={here({ tab: key })} aria-current={tab === key ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>

      <div className="set-body">
        {tab === "team" ? (
          <>
            <div className="set-sec">
              <div className="set-label">
                <h2>Local Admins</h2>
                <p>Adding or removing a Local Admin is done by the Global team.</p>
              </div>
              <div className="re-list">
                {team.length === 0 ? (
                  <div className="re-row">
                    <span className="muted small">Nobody yet.</span>
                  </div>
                ) : (
                  team.map((role) => {
                    const name =
                      people?.find((p) => p.id === role.profile_id)?.full_name ?? "A member";
                    return (
                      <div className="re-row set-person" key={`${role.profile_id}-${role.scope_id}`}>
                        <div className="re-who">
                          <Av name={name} className="av-sm" />
                          <div>
                            <b>{name}</b>
                            <small>Local Admin, {current?.name}</small>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            <div className="set-sec">
              <div className="set-label">
                <h2>Monthly recognition</h2>
                <p>A thank you for the energy you give the Village.</p>
              </div>
              <div className="panel set-note">
                <span className="ed-status re-wait">Scheduled</span>
                <span className="muted small">The amount is still to be decided.</span>
              </div>
            </div>
          </>
        ) : tab === "global" ? (
          <>
            <div className="set-sec">
              <div className="set-label">
                <h2>Write to the Global team</h2>
                <p>Something you need, something not working, or something worth copying.</p>
              </div>
              <ContactGlobalForm />
            </div>
            <div className="set-sec">
              <div className="set-label">
                <h2>Decided by Global</h2>
                <p>These are not set from here.</p>
              </div>
              <div className="panel set-list">
                {decidedByGlobal.map((item) => (
                  <div key={item}>
                    <Ic name="lock" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : current ? (
          <div className="set-sec">
            <div className="set-label">
              <h2>{current.name}</h2>
              <p>Its name, time zone, description and event defaults.</p>
            </div>
            <VillageSettingsForm key={current.id} village={current} />
          </div>
        ) : (
          <div className="tiles-empty">
            <Ic name="pin" />
            <div>You do not run a Village yet.</div>
          </div>
        )}
      </div>
    </main>
  );
}