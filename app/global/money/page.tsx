import Link from "next/link";
import { Empty } from "@/components/empty";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/member";
import { RefundDecision, PayoutForm } from "../plans/money-forms";

export default async function GlobalMoneyPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab = "" } = await searchParams;
  const supabase = await createClient();

  // What the educator keeps, as the Global team set it.
  const { data: shareSetting } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "educator_share")
    .maybeSingle();
  const shareNow = Number(shareSetting?.value ?? 70);

  const [{ data: payments }, { data: subscriptions }, { count: paidMembers }] =
    await Promise.all([
      supabase
        .from("payments")
        .select("id, kind, amount_cents, currency, status, created_at, profile_id, guest_email")
        // Taken so far was computed from whatever fifty rows came back,
        // so it stopped growing at fifty payments, and it added dirhams
        // to euros and printed the result with no currency at all.
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase
        .from("subscriptions")
        .select("id, status, current_period_end, profile_id")
        .eq("status", "active"),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("plan", "paid"),
    ]);

  // The course side of the money: what sold, who wants a refund, and what
  // each educator is owed.
  const [{ data: sales }, { data: refundAsks }, { data: payouts }] =
    await Promise.all([
      supabase
        .from("course_sales")
        .select("purchase_id, course_title, educator_id, amount_cents, educator_cents, currency, status, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("refund_requests")
        .select("id, purchase_id, profile_id, reason, status, created_at")
        .eq("status", "new")
        .order("created_at", { ascending: false }),
      supabase.from("payouts").select("person_id, net_cents, status, kind"),
    ]);

  const owedBy = new Map<string, { owed: number; currency: string }>();
  for (const sale of sales ?? []) {
    if (sale.status !== "paid" || !sale.educator_id) continue;
    const row = owedBy.get(sale.educator_id) ?? { owed: 0, currency: sale.currency };
    row.owed += sale.educator_cents ?? 0;
    owedBy.set(sale.educator_id, row);
  }
  for (const payout of payouts ?? []) {
    if (payout.status !== "paid") continue;
    const row = owedBy.get(payout.person_id);
    if (row) row.owed -= payout.net_cents;
  }

  const ids = [
    ...new Set([
      ...(payments ?? []).map((p) => p.profile_id).filter(Boolean),
      ...(sales ?? []).map((s) => s.educator_id).filter(Boolean),
      ...(refundAsks ?? []).map((r) => r.profile_id).filter(Boolean),
    ]),
  ] as string[];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name").in("id", ids)
    : { data: [] };

  // One figure per currency. A single number across AED and EUR is not a
  // number anybody can act on.
  const takenByCurrency = new Map<string, number>();
  for (const p of payments ?? []) {
    if (p.status !== "paid") continue;
    const ccy = (p.currency ?? "EUR").toUpperCase();
    takenByCurrency.set(ccy, (takenByCurrency.get(ccy) ?? 0) + p.amount_cents);
  }

  const taken = [...takenByCurrency.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([ccy, cents]) =>
      (cents / 100).toLocaleString("en-GB", { style: "currency", currency: ccy })
    );

  return (
    <main className="wrap">
      <section className="sec">
        <h1>Payments and payouts</h1>
        <p className="lead">
          Memberships and event tickets. Rows appear here once Stripe is
          connected.
        </p>
      </section>

      <nav className="tabs set-tabs" style={{ marginBottom: 24 }}>
        <Link href="/global/money" aria-current={tab === "courses" ? undefined : "page"}>
          Memberships and tickets
        </Link>
        <Link href="/global/money?tab=courses" aria-current={tab === "courses" ? "page" : undefined}>
          Courses
          {(refundAsks ?? []).length ? <span className="count" style={{ marginLeft: 6 }}>{(refundAsks ?? []).length}</span> : null}
        </Link>
      </nav>

      {tab === "courses" ? null : (
      <>
      <section className="sec">
        <div className="g3">
          <div className="panel">
            <h3>Village Members</h3>
            <p className="lead" style={{ margin: 0 }}>{paidMembers ?? 0}</p>
          </div>
          <div className="panel">
            <h3>Active subscriptions</h3>
            <p className="lead" style={{ margin: 0 }}>
              {(subscriptions ?? []).length}
            </p>
          </div>
          <div className="panel">
            <h3>Taken so far</h3>
            <p className="lead" style={{ margin: 0 }}>
              {taken.length === 0 ? "Nothing yet" : taken.join("  ·  ")}
            </p>
          </div>
        </div>
      </section>

      <section className="sec">
        <h2>Recent payments</h2>
        {(payments ?? []).length === 0 ? (
          <Empty line="Nothing yet. Nothing is charged until Stripe is live." />
        ) : (
          <div className="divide">
            {(payments ?? []).map((payment) => (
              <div className="li linkrow" key={payment.id}>
                <div>
                  <b>
                    {(payment.amount_cents / 100).toFixed(2)} {payment.currency}
                  </b>
                  <div className="muted small">
                    {payment.kind}.{" "}
                    {people?.find((p) => p.id === payment.profile_id)?.full_name ??
                      payment.guest_email ??
                      "A guest"}
                    . {timeAgo(payment.created_at)}.
                  </div>
                </div>
                <div className="rowmeta">
                  <span
                    className={`chip ${payment.status === "paid" ? "chip-mint" : ""}`}
                  >
                    {payment.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      </>
      )}

      {tab !== "courses" ? null : (
      <section className="sec">
        <div className="gside">
          <div className="stack">
            <div className="panel">
              <h3>Refunds asked for</h3>
              {(refundAsks ?? []).length === 0 ? (
                <p className="muted small" style={{ marginTop: 8 }}>
                  Nothing waiting.
                </p>
              ) : (
                <div className="stack" style={{ marginTop: 12 }}>
                  {(refundAsks ?? []).map((request) => (
                    <div className="panel panel-wash" key={request.id}>
                      <p className="muted small">
                        {people?.find((p) => p.id === request.profile_id)
                          ?.full_name ?? "A member"}
                        . {timeAgo(request.created_at)}
                      </p>
                      <p style={{ marginTop: 8 }}>{request.reason}</p>
                      <RefundDecision id={request.id} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="panel">
              <h3>Course sales</h3>
              {(sales ?? []).length === 0 ? (
                <p className="muted small" style={{ marginTop: 8 }}>
                  Nothing sold yet.
                </p>
              ) : (
                <div className="divide" style={{ marginTop: 12 }}>
                  {(sales ?? []).slice(0, 25).map((sale) => (
                    <div className="li linkrow" key={sale.purchase_id}>
                      <div>
                        <b>{sale.course_title}</b>
                        <div className="muted small">
                          {people?.find((p) => p.id === sale.educator_id)
                            ?.full_name ?? "An educator"}
                          . {timeAgo(sale.created_at)}
                        </div>
                      </div>
                      <div className="rowmeta">
                        <span className={`chip ${sale.status === "paid" ? "chip-mint" : ""}`}>
                          {(sale.amount_cents / 100).toFixed(0)} {sale.currency}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="stack">
            {owedBy.size ? (
              <PayoutForm
                share={shareNow}
                educators={[...owedBy.entries()].map(([id, row]) => ({
                  id,
                  name: people?.find((p) => p.id === id)?.full_name ?? "An educator",
                  owed: row.owed,
                  currency: row.currency,
                }))}
              />
            ) : (
              <div className="panel panel-wash">
                <h3>Payouts</h3>
                <p className="muted small" style={{ marginTop: 8 }}>
                  Nothing to pay out until a course sells.
                </p>
              </div>
            )}

            <div className="panel panel-wash">
              <h3>The share</h3>
              <p className="muted small" style={{ marginTop: 8 }}>
                Educators keep a share of each sale. Changing it later never changes a payout already agreed.
              </p>
              <Link className="btn btn-ghost" href="/global/plans">
                Plans and prices
              </Link>
            </div>
          </div>
        </div>
      </section>
      )}

    </main>
  );
}