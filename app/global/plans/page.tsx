import { createClient } from "@/lib/supabase/server";
import { Empty } from "@/components/empty";
import { requireGlobal } from "@/lib/access";
import { PlanForm, VillageRateForm } from "./forms";
import { Crumbs } from "@/components/crumbs";
import Link from "next/link";
import { EditList, EditRow } from "@/components/edit-row";
import { Monogram, KindMark } from "@/components/tile";

export const metadata = { title: "Plans, the Global team" };

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  const { show = "" } = await searchParams;
  await requireGlobal();
  const supabase = await createClient();

  const [{ data: plans }, { data: rates }] = await Promise.all([
    supabase
      .from("plans")
      .select("id, slug, name, blurb, price_cents, currency, interval, features, active")
      .order("position"),
    // What members are actually charged. Per Village, in the Village's own
    // currency, which is what /membership prints and what /upgrade builds
    // the checkout from.
    supabase
      .from("village_pricing")
      .select(
        "village_id, village_name, currency, month_cents, year_cents, founding_month_cents, founding_year_cents, founding_seats, founding_taken, founding_open"
      )
      .eq("plan_slug", "paid")
      .order("village_name"),
  ]);

  // village_pricing does not carry founding_days, and the form needs it.
  const { data: days } = await supabase
    .from("village_plans")
    .select("village_id, founding_days");

  const paidPlanId = (plans ?? []).find((p) => p.slug === "paid")?.id ?? "";

  return (
    <main className="wrap">
        <section className="sec">
          <Crumbs trail={[["The Global team", "/global"], ["Plans"]]} />
          <h1>Plans and benefits</h1>
          <p className="lead">
            Plan names, what they give, and the rate in each Village.
          </p>
        </section>

        <nav className="tabs set-tabs" style={{ marginBottom: 20 }}>
          <Link href="/global/plans" aria-current={show === "rates" ? undefined : "page"}>
            Plans
          </Link>
          <Link href="/global/plans?show=rates" aria-current={show === "rates" ? "page" : undefined}>
            What each Village charges
          </Link>
        </nav>

        {show === "rates" ? (
          <>
            <p className="ed-count">Members keep the rate they joined on. Payment is collected centrally.</p>
            {(rates ?? []).length === 0 ? (
              <Empty line="No Village has a rate yet." />
            ) : (
              <EditList>
                {(rates ?? []).map((rate) => (
                  <EditRow
                    key={rate.village_id}
                    mark={<Monogram name={rate.village_name ?? "Village"} />}
                    title={rate.village_name ?? "Village"}
                    meta={
                      rate.month_cents
                        ? `${(rate.month_cents / 100).toFixed(0)} ${rate.currency} a month, ${((rate.year_cents ?? 0) / 100).toFixed(0)} a year`
                        : "No rate set"
                    }
                    status={
                      <span className={`ed-status ${rate.founding_open ? "on" : "off"}`}>
                        {rate.founding_open
                          ? `Founding ${rate.founding_taken ?? 0} of ${rate.founding_seats ?? 0}`
                          : "Founding closed"}
                      </span>
                    }
                  >
                    <VillageRateForm
                      planId={paidPlanId}
                      rate={{
                        ...rate,
                        founding_days:
                          (days ?? []).find((d) => d.village_id === rate.village_id)?.founding_days ?? 90,
                      }}
                    />
                  </EditRow>
                ))}
              </EditList>
            )}
          </>
        ) : (
          <EditList>
            {(plans ?? []).map((plan) => (
              <EditRow
                key={plan.id}
                mark={<KindMark icon="card" tone={plan.slug === "paid" ? "ink" : "mint"} />}
                title={plan.name}
                meta={plan.blurb ?? undefined}
                status={
                  <span className={`ed-status ${plan.active ? "on" : "off"}`}>
                    {plan.active ? "Offered" : "Not offered"}
                  </span>
                }
              >
                <PlanForm plan={plan} />
              </EditRow>
            ))}
          </EditList>
        )}
    </main>
  );
}