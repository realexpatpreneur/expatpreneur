import { AddPanel } from "@/components/edit-row";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { timeAgo } from "@/lib/member";
import { ProposePartnerForm } from "./forms";
import { Crumbs } from "@/components/crumbs";

export const metadata = { title: "Partnered events, the Local Admin workspace" };

export default async function AdminPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  await requireAdmin();
  const supabase = await createClient();

  const { data: requests } = await supabase
    .from("partnered_events")
    .select("id, title, partner, partner_gets, members_get, conditions, status, created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <main className="wrap">
        <section className="sec">
          <Crumbs trail={[["Events", "/admin/events"], ["Partnered events"]]} />
          <h1>Partnered events</h1>
          <p className="lead">
            Sponsored and co-branded events. Global approves them.
          </p>
          <AddPanel label="Propose a partner">
            <ProposePartnerForm />
          </AddPanel>
          {done ? (
            <div className="flag ok">
              Sent. The Global team has been told.
            </div>
          ) : null}
        </section>

        <section className="sec">
          <div>
            <div className="stack">
              <div className="panel">
                <h3>What you have proposed</h3>
                {(requests ?? []).length === 0 ? (
                  <p className="muted small" style={{ marginTop: 8 }}>
                    Nothing yet.
                  </p>
                ) : (
                  <div className="divide" style={{ marginTop: 12 }}>
                    {(requests ?? []).map((request) => (
                      <div className="li linkrow" key={request.id}>
                        <div>
                          <b>{request.title}</b>
                          <div className="muted small">
                            {request.partner}. {timeAgo(request.created_at)}
                            {request.conditions ? `. ${request.conditions}` : ""}
                          </div>
                        </div>
                        <div className="rowmeta">
                          <span
                            className={`chip ${request.status === "approved" ? "chip-mint" : ""}`}
                          >
                            {request.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="panel panel-wash">
                <h3>The usual conditions</h3>
                <p className="muted small" style={{ marginTop: 8 }}>
                  No member data is shared with partners.
                </p>
              </div>
            </div>
          </div>
        </section>
    </main>
  );
}