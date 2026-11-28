import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { MediaForm } from "../resources/forms";
import { PageTop, KindMark } from "@/components/tile";
import { EditList, EditRow, AddPanel } from "@/components/edit-row";
import { Ic } from "@/components/icon";

const MEDIA_LOOK: Record<string, { icon: string; tone: "blue" | "sun" | "pink" | "mint"; label: string }> = {
  video: { icon: "video", tone: "pink", label: "Video" },
  episode: { icon: "mic", tone: "sun", label: "Podcast" },
  article: { icon: "book", tone: "blue", label: "Article" },
};

export const metadata = { title: "Watch and Listen, Admin" };

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; add?: string }>;
}) {
  const { done, add } = await searchParams;
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data: items } = await supabase
    .from("media_items")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="wrap">
      <PageTop
        title="Watch and Listen"
        lead="Videos, podcasts and articles."
        action={
          admin.isGlobal ? (
            <AddPanel label="Add a piece" open={Boolean(add)}>
              <MediaForm />
            </AddPanel>
          ) : null
        }
      />
      {done ? <div className="flag ok" style={{ marginBottom: 16 }}>Saved.</div> : null}
      {!admin.isGlobal ? (
        <div className="flag hold" style={{ marginBottom: 16 }}>
          Managed by the Global team. You can look, but not save.
        </div>
      ) : null}

      {(items ?? []).length === 0 ? (
        <div className="tiles-empty">
          <Ic name="video" />
          <div>Nothing yet.</div>
        </div>
      ) : (
        <>
          <p className="ed-count">{(items ?? []).length} pieces</p>
          <EditList>
            {(items ?? []).map((item) => {
              const look = MEDIA_LOOK[item.kind] ?? MEDIA_LOOK.video;
              return (
                <EditRow
                  key={item.id}
                  mark={<KindMark icon={look.icon} tone={look.tone} />}
                  title={item.title}
                  meta={[look.label, item.description ?? item.summary ?? null].filter(Boolean).join(" · ")}
                  status={
                    <span className={`ed-status ${item.published_at ? "on" : "off"}`}>
                      {item.published_at ? "Published" : "Draft"}
                    </span>
                  }
                >
                  <MediaForm item={item} />
                </EditRow>
              );
            })}
          </EditList>
        </>
      )}
    </main>
  );
}