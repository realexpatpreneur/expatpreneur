import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAccount, isPaid, hasLeft } from "@/lib/member";
import {
  AccountForm,
  ProfileSettingsForm,
  NotificationForm,
  PrivacyForm,
  MyDataButtons,
  UnblockButton,
  LeaveForm,
  ScopeForm,
} from "./forms";
import { signOut } from "./actions";

export const metadata = { title: "Settings, ExpatPreneurs Global" };

const tabs = [
  ["account", "Account"],
  ["profile", "Profile"],
  ["membership", "Membership"],
  ["notifications", "Notifications"],
  ["privacy", "Privacy"],
] as const;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  const { show = "account" } = await searchParams;
  // requireAccount, not requireMember: an unpaid member has to be able
  // to reach their settings, because sign out is on this page.
  const member = await requireAccount("/settings");
  const supabase = await createClient();

  const [
    { data: profile },
    { data: prefs },
    { data: subscription },
    { data: village },
    { data: circle },
    { data: blocked },
    { data: plans },
    { data: siteSettings },
    { data: scopeRow },
  ] = await Promise.all([
    supabase
      .from("member_records")
      .select("*")
      .eq("id", member.id)
      .maybeSingle(),
    supabase
      .from("notification_prefs")
      .select("replies, messages, events, announcements, digest, newsletter")
      .eq("profile_id", member.id)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("status, current_period_end, provider_customer")
      .eq("profile_id", member.id)
      .maybeSingle(),
    member.village_id
      ? supabase
          .from("villages")
          .select("name, kind")
          .eq("id", member.village_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    member.circle_id
      ? supabase
          .from("circles")
          .select("name")
          .eq("id", member.circle_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("blocks").select("blocked_id").eq("blocker_id", member.id),
    supabase
      .from("plans")
      .select("slug, name, price_cents, currency, interval, features")
      .eq("active", true)
      .order("position"),
    supabase
      .from("settings")
      .select("key, value")
      .in("key", ["default_language", "languages_prepared"]),
    supabase.from("profiles").select("scope").eq("id", member.id).maybeSingle(),
  ]);
  const myScope = (scopeRow?.scope as string | null) ?? null;

  // What this member will actually be charged. plans.price_cents is a
  // network wide number that nothing reads at checkout: the price comes
  // from village_pricing, per Village and per currency. Quoting the plans
  // row here told a Dubai member fifty euros a month and then charged
  // them fifty nine dirhams, which is two different currencies and a
  // seven times difference, two clicks apart.
  const { data: rate } = profile?.village_id
    ? await supabase
        .from("village_pricing")
        .select("currency, month_cents, year_cents, founding_month_cents, founding_year_cents, founding_open")
        .eq("plan_slug", "paid")
        .eq("village_id", profile.village_id)
        .maybeSingle()
    : { data: null };

  // The founding rate while there are seats, the standard one after.
  const monthCents = rate
    ? (rate.founding_open ? rate.founding_month_cents : null) ?? rate.month_cents
    : null;

  const rateCurrency = rate?.currency ?? null;

  if (!profile) return null;

  // The languages a member may choose are the one the platform is
  // written in plus the ones the Global team has marked as ready. That
  // list lives in Global settings, so this page cannot promise a
  // translation that does not exist.
  const settingRows = (siteSettings ?? []) as { key: string; value: string }[];
  const setting = (key: string) =>
    settingRows.find((s) => s.key === key)?.value ?? "";
  const defaultLanguage = setting("default_language") || "English";
  const availableLanguages = [
    defaultLanguage,
    ...setting("languages_prepared")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ].filter((l, i, all) => all.indexOf(l) === i);

  const blockedIds = (blocked ?? []).map((b) => b.blocked_id);
  const { data: blockedPeople } = blockedIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", blockedIds)
    : { data: [] };

  const settings = prefs ?? {
    replies: true,
    messages: true,
    events: true,
    announcements: true,
    digest: true,
    newsletter: false,
  };

  const paidPlan = plans?.find((p) => p.slug === "paid");
  const money = (cents: number, currency: string) =>
    (cents / 100).toLocaleString("en-GB", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    });

  const priceLine =
    monthCents && rateCurrency ? `${money(monthCents, rateCurrency)} a month` : null;

  const villageLine = `${village?.name ?? "No"} Village${
    circle?.name ? `, ${circle.name}` : ""
  }.`;

  return (
    <WorkspaceShell kind="member" nav="/settings">
        <section className="sec">
          <h1>Settings</h1>
          <div className="tabs">
            {tabs.map(([key, label]) => (
              <Link
                className={`chip ${show === key ? "chip-mint" : ""}`}
                href={`/settings?show=${key}`}
                key={key}
              >
                {label}
              </Link>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="stack" style={{ maxWidth: 760 }}>
            {show === "account" ? (
              <>
                <AccountForm
                  account={{
                    email: profile.email ?? "",
                    phone: profile.phone,
                    time_zone: profile.time_zone ?? "Asia/Dubai",
                    language: profile.language ?? defaultLanguage,
                  }}
                  languages={availableLanguages}
                />
                <div className="panel">
                  <h3>Your Village</h3>
                  <p className="muted small" style={{ marginTop: 4 }}>
                    {villageLine}
                  </p>
                  <Link className="btn btn-ghost" href="/settings/transfer">
                    Request a transfer to another Village
                  </Link>
                </div>
                <div className="panel">
                  <h3>Signing out</h3>
                  <form action={signOut} style={{ marginTop: 12 }}>
                    <button className="btn btn-ghost" type="submit">
                      Sign out
                    </button>
                  </form>
                </div>
              </>
            ) : null}

            {show === "profile" ? <ProfileSettingsForm profile={profile} /> : null}

            {show === "membership" ? (
              <>
                <div className="panel">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <div>
                      <h3>{isPaid(member) ? "Village Member" : "Membership"}</h3>
                      <p className="muted small">
                        {isPaid(member)
                          ? subscription?.current_period_end
                            ? `Renews on ${new Date(
                                subscription.current_period_end
                              ).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}`
                            : member.free
                              ? "Free for now. Membership costs nothing at the moment."
                              : member.complimentary
                                ? "Complimentary, given by an admin."
                                : "Active"
                          : hasLeft(member)
                            ? "This account has been closed. Your Local Admin can tell you where it stands, and can open it again."
                            : "Village Membership is not active on this account."}
                      </p>
                    </div>
                    {isPaid(member) ? (
                      <span className="chip chip-mint">Active</span>
                    ) : hasLeft(member) ? (
                      /* No checkout here. Paying would not put the status
                         back, because only an admin can do that, so the
                         button would take money for nothing. */
                      <span className="chip">Closed</span>
                    ) : (
                      <Link className="btn btn-primary" href="/upgrade">
                        Upgrade to Village Membership
                      </Link>
                    )}
                  </div>

                  {isPaid(member) && member.free && !subscription ? (
                    /* Payments are set aside: nothing to pay, no card, no
                       renewal date. The plan is named and that is all. */
                    <dl className="kv">
                      <dt>Plan</dt>
                      <dd>Village Member, free for now</dd>
                    </dl>
                  ) : isPaid(member) ? (
                    <>
                      <dl className="kv">
                        <dt>Plan</dt>
                        <dd>
                          Village Member
                          {member.complimentary
                            ? ", complimentary"
                            : priceLine
                              ? `, ${priceLine}`
                              : ""}
                        </dd>
                        <dt>Payment method</dt>
                        <dd>Held by Stripe</dd>
                        <dt>Next payment</dt>
                        <dd>
                          {subscription?.current_period_end
                            ? new Date(
                                subscription.current_period_end
                              ).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })
                            : "Not known yet"}
                        </dd>
                      </dl>
                      <div className="row" style={{ marginTop: 16 }}>
                        <Link className="btn btn-ghost" href="/upgrade">
                          Update card
                        </Link>
                        <Link className="btn btn-ghost" href="/settings/receipts">
                          Receipts
                        </Link>
                        <Link className="btn btn-ghost" href="/upgrade">
                          Cancel Village Membership
                        </Link>
                      </div>
                    </>
                  ) : hasLeft(member) ? (
                    /* A closed account is told where it stands and
                       nothing else. The block below this one is for
                       somebody whose membership has not started yet: it
                       quotes a price, says the member side opens when
                       their membership begins, and offers the checkout.
                       All three are untrue here, and sitting under a
                       Closed chip they read as a broken page. */
                    <dl className="kv">
                      <dt>What you have</dt>
                      <dd>
                        Your profile and these settings. The rest of the
                        network is closed to you.
                      </dd>
                      <dt>Opening it again</dt>
                      <dd>
                        Your Local Admin does this. There is nothing to pay
                        and nothing to do here.
                      </dd>
                    </dl>
                  ) : (
                    <>
                      {/* This read "What you have: Your Village and
                          Circle, the Directory, Ask and Offer, resources
                          and local events" and "Cost: Nothing. Membership
                          comes with your invitation." Both were untrue.
                          0067 put the Circle and the Directory behind the
                          plan, and 0066 says membership begins when it is
                          paid for, so what somebody here actually has is
                          this page and their profile. */}
                      <dl className="kv">
                        <dt>What you have</dt>
                        <dd>
                          Your profile and these settings. The member side opens
                          when your membership begins.
                        </dd>
                        <dt>Village Membership</dt>
                        <dd>
                          {priceLine ? priceLine : "Price to be confirmed"}
                        </dd>
                        <dt>Payment method</dt>
                        <dd>None saved yet</dd>
                      </dl>
                      <div className="panel panel-wash" style={{ marginTop: 16 }}>
                        <p className="muted small" style={{ margin: 0 }}>
                          Village Membership is the platform: your Circle and
                          its group, the Directory of the whole network, Ask and
                          Offer, Hubs and Pods, messages, and events in your own
                          Village and in every other one.
                        </p>
                        <Link
                          className="btn btn-primary"
                          href="/upgrade"
                          style={{ marginTop: 12 }}
                        >
                          Village Membership
                        </Link>
                      </div>
                    </>
                  )}
                </div>

                <div className="panel">
                  <h3>Your Village</h3>
                  <p className="muted small" style={{ marginTop: 4 }}>
                    {villageLine}
                  </p>
                  <Link className="btn btn-ghost" href="/settings/transfer">
                    Request a transfer to another Village
                  </Link>
                </div>

                {/* Local, Global or both (0087). Recorded for the plans
                    Kristiane described; while membership is free it
                    closes nothing. */}
                <div className="panel">
                  <h3>Where you take part</h3>
                  {village?.kind === "global" ? (
                    <p className="muted small" style={{ marginTop: 4 }}>
                      Your Village is the Global Village: global events, online
                      Circles and members in every Village. To add a city, ask
                      to move to that Village above.
                    </p>
                  ) : (
                    <>
                      <p className="muted small" style={{ marginTop: 4 }}>
                        {myScope
                          ? "You can change this at any time."
                          : "You have not chosen yet. Tell us how you take part."}
                      </p>
                      <ScopeForm scope={myScope} villageName={village?.name ?? null} />
                    </>
                  )}
                </div>
              </>
            ) : null}

            {show === "notifications" ? (
              <NotificationForm prefs={settings} />
            ) : null}

            {show === "privacy" ? (
              <>
                <PrivacyForm
                  privacy={{
                    public_profile: profile.public_profile,
                    show_business: profile.show_business ?? true,
                    findable_elsewhere: profile.findable_elsewhere ?? true,
                  }}
                />

                <div className="panel">
                  <h3>Your data</h3>
                  <div style={{ marginTop: 12 }}>
                    <MyDataButtons />
                  </div>
                </div>

                {/* The blocks table, its policies and its grant all
                    exist, and nothing in the platform inserts a block or
                    reads one, so there is no way to block anybody and this
                    panel could only ever say nobody is blocked. It is
                    shown only when there is something in it, which today
                    means never, rather than implying a feature that is not
                    there. Anybody who needs somebody dealt with uses
                    /report, which does work. */}
                {(blockedPeople ?? []).length > 0 ? (
                  <div className="panel">
                    <h3>Blocked members</h3>
                    <div className="stack" style={{ marginTop: 12 }}>
                      {(blockedPeople ?? []).map((person) => (
                        <UnblockButton
                          key={person.id}
                          id={person.id}
                          name={person.full_name}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="panel">
                  <h3>Leaving</h3>
                  <p className="muted small" style={{ marginTop: 8 }}>
                    Your profile comes down and your Local Admin takes you out
                    of the WhatsApp groups.
                  </p>
                  <LeaveForm />
                </div>
              </>
            ) : null}
          </div>
        </section>
      </WorkspaceShell>
  );
}