import { Empty } from "@/components/empty";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { timeAgo } from "@/lib/member";
import { AnnouncementForm } from "../members/forms";

export const metadata = { title: "Announcements, Admin" };

export default async function AnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const admin = await requireAdmin();
  const supabase = await createClient();

  const [{ data: announcements }, { data: village }] = await Promise.all([
    supabase
      .from("announcements")
      .select("id, title, body, audience, sent_at, created_at, village_id")
      .order("created_at", { ascending: false })
      .limit(30),
    admin.homeVillageId
      ? supabase
          .from("villages")
          .select("name")
          .eq("id", admin.homeVillageId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const rows = (announcements ?? []).filter(
    (a) => admin.isGlobal || !a.village_id || admin.villageIds.includes(a.village_id)
  );

  return (
    <main className="wrap">
      <section className="sec">
        <h1>Announcements</h1>
        <p className="lead">
          One message to the whole Village. One a week at most, so it gets read.
        </p>
        {done ? <div className="flag ok">Sent.</div> : null}
      </section>

      <div className="ann-grid">
        <div>
          <h2 className="ann-h">Write one</h2>
          <AnnouncementForm villageName={village?.name ?? null} />
        </div>
        <div>
          <h2 className="ann-h">Sent</h2>
          {rows.length === 0 ? (
            <Empty line="Nothing sent yet." tight />
          ) : (
            <div className="ann-list">
              {rows.map((row) => (
                <article className="ann" key={row.id}>
                  <span className="ann-when">{timeAgo(row.created_at)}</span>
                  <b>{row.title}</b>
                  <p>{row.body}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}