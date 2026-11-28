import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { ResourceForm } from "./forms";
import { PageTop, KindMark } from "@/components/tile";
import { EditList, EditRow, AddPanel } from "@/components/edit-row";
import { Ic } from "@/components/icon";

const KIND_LOOK: Record<string, { icon: string; tone: "blue" | "sun" | "pink"; label: string }> = {
  guide: { icon: "book", tone: "blue", label: "Guide" },
  template: { icon: "edit", tone: "sun", label: "Template" },
  recording: { icon: "play", tone: "pink", label: "Recording" },
};

export const metadata = { title: "Resources, Admin" };

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; add?: string }>;
}) {
  const { done, add } = await searchParams;
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data: resources } = await supabase
    .from("resources")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = (resources ?? []).filter(
    (r) =>
      admin.isGlobal ||
      r.all_villages ||
      (r.village_id && admin.villageIds.includes(r.village_id))
  );

  return (
    <main className="wrap">
      <PageTop
        title="Resources"
        lead="Guides, templates and recordings for your Village."
        action={
          <AddPanel label="Add a resource" open={Boolean(add)}>
            <ResourceForm />
          </AddPanel>
        }
      />
      {done ? <div className="flag ok" style={{ marginBottom: 16 }}>Saved.</div> : null}

      {rows.length === 0 ? (
        <div className="tiles-empty">
          <Ic name="book" />
          <div>Nothing yet. Add the first one.</div>
        </div>
      ) : (
        <>
          <p className="ed-count">{rows.length} resource{rows.length === 1 ? "" : "s"}</p>
          <EditList>
            {rows.map((resource) => {
              const look = KIND_LOOK[resource.kind] ?? KIND_LOOK.guide;
              return (
                <EditRow
                  key={resource.id}
                  mark={<KindMark icon={look.icon} tone={look.tone} />}
                  title={resource.title}
                  meta={[look.label, resource.description].filter(Boolean).join(" · ")}
                  status={
                    <span className={`ed-status ${resource.all_villages ? "on" : "off"}`}>
                      {resource.all_villages ? "Every Village" : "This Village"}
                    </span>
                  }
                >
                  <ResourceForm resource={resource} />
                </EditRow>
              );
            })}
          </EditList>
        </>
      )}
    </main>
  );
}