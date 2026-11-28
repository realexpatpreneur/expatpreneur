import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { Tile, KindMark, PageTop } from "@/components/tile";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { myRoles } from "@/lib/roles";
import { requireMember, isPaid } from "@/lib/member";

export const metadata = { title: "Resources, ExpatPreneurs Global" };

// Each kind of resource has its own mark, so a grid of them reads at a
// glance.
const KIND_LOOK: Record<string, { icon: string; tone: "blue" | "sun" | "pink" }> = {
  guide: { icon: "book", tone: "blue" },
  template: { icon: "edit", tone: "sun" },
  recording: { icon: "play", tone: "pink" },
};

const kindLabel: Record<string, string> = {
  guide: "Guide",
  template: "Template",
  recording: "Recording",
};

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  const { show = "all" } = await searchParams;
  const member = await requireMember("/library");

  // Local Admins and the Global team keep the library, so they get the
  // button to add to it here, where they are looking at it.
  const keepsLibrary = (await myRoles()).localAdmin;
  const supabase = await createClient();

  let query = supabase
    .from("resources")
    .select("id, title, kind, description, url, all_villages, village_id, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (show !== "all") query = query.eq("kind", show);

  const [{ data: resources }, { data: villages }] = await Promise.all([
    query,
    supabase.from("villages").select("id, name"),
  ]);

  const villageName = (id: string | null) =>
    villages?.find((v) => v.id === id)?.name ?? null;

  return (
    <WorkspaceShell kind="member" nav="/library">
        <PageTop
          title="Resources"
          lead="What members worked out, written down."
          action={
            keepsLibrary ? (
              <Link className="btn btn-primary" href="/admin/resources?add=1">
                <Ic name="plus" />
                Add a resource
              </Link>
            ) : null
          }
        />

        <div className="ws-tools">
          <div className="filters">
            {[
              ["all", "Everything"],
              ["guide", "Guides"],
              ["template", "Templates"],
              ["recording", "Recordings"],
            ].map(([key, label]) => (
              <Link
                key={key}
                className={`fchip ${show === key ? "on" : ""}`}
                href={`/library?show=${key}`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <section className="sec">
          {(resources ?? []).length === 0 ? (
            <div className="tiles-empty">
              <Ic name="book" />
              <div>Nothing here yet.</div>
            </div>
          ) : (
            <div className="tiles">
              {(resources ?? []).map((resource) => {
                const look = KIND_LOOK[resource.kind] ?? KIND_LOOK.guide;
                return (
                  <Tile
                    key={resource.id}
                    href={resource.url ?? `/library?show=${resource.kind}`}
                    external={Boolean(resource.url)}
                    mark={<KindMark icon={look.icon} tone={look.tone} />}
                    kicker={kindLabel[resource.kind] ?? resource.kind}
                    title={resource.title}
                    text={resource.description}
                    foot={
                      <>
                        <Ic name="pin" />
                        {resource.all_villages
                          ? "Every Village"
                          : villageName(resource.village_id) ?? "Your Village"}
                      </>
                    }
                  />
                );
              })}
            </div>
          )}

          {!isPaid(member) ? (
            <div className="panel panel-wash" style={{ marginTop: 16 }}>
              <h3>Resources from other Villages</h3>
              <p className="muted small" style={{ marginTop: 8 }}>
                What Dubai learned about licensing is not much use in Lisbon,
                but some of it travels. Village Membership opens the library of
                every Village.
              </p>
              <Link className="btn btn-ghost" href="/upgrade">
                See Village Membership
              </Link>
            </div>
          ) : null}
        </section>
      </WorkspaceShell>
  );
}