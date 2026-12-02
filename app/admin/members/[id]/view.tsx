import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { ROLES_THAT_CARRY_MEMBERSHIP, STATUSES_IN_PLACE } from "@/lib/member";
import { money } from "@/lib/pricing";
import { MemberForm } from "../forms";
import { MemberRoleForm, EndRole } from "@/app/global/forms";
import { Crumbs } from "@/components/crumbs";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";
import { say, roleLabel, memberStatusLabel, readableDate } from "@/lib/labels";
import { profileOf } from "@/lib/names";

// One member, shared by the Local Admin and Global workspaces.
export async function MemberView({
  params,
  searchParams,
  base,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string }>;
  base: string;
}) {
  const { id } = await params;
  const { done } = await searchParams;
  const { isGlobal } = await requireAdmin();
  const supabase = await createClient();

  const { data: member } = await supabase
    .from("member_records")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!member) notFound();

  // The money is readable by the Global team only, which is what
  // subscriptions_own and payments_own in 0002 say, so a Local Admin
  // gets the verdict without the figures behind it.
  const [{ data: village }, { data: circles }, { data: roles }, subscription, payment, { data: allVillages }, { data: allPods }, { data: allGroups }, { data: allCircles }] =
    await Promise.all([
      member.village_id
        ? supabase
            .from("villages")
            .select("name")
            .eq("id", member.village_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      member.village_id
        ? supabase
            .from("circle_capacity")
            .select("circle_id, name, places_left")
            .eq("village_id", member.village_id)
        : Promise.resolve({ data: [] }),
      supabase
        .from("member_roles")
        .select("id, role, scope, scope_id, starts_on")
        .eq("profile_id", id)
        .is("ended_at", null),
      isGlobal
        ? supabase
            .from("subscriptions")
            .select("status, current_period_end, cancel_at, created_at")
            .eq("profile_id", id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      isGlobal
        ? supabase
            .from("payments")
            .select("amount_cents, currency, status, created_at")
            .eq("profile_id", id)
            .eq("kind", "membership")
            .order("created_at", { ascending: false })
            .limit(1)
        : Promise.resolve({ data: [] }),
      isGlobal
        ? supabase.from("villages").select("id, name").neq("status", "archived").order("name")
        : Promise.resolve({ data: [] as { id: string; name: string }[] }),
      // Pod Lead and Industry Lead are given for a Pod or a Group.
      isGlobal
        ? supabase.from("pods").select("id, name").neq("status", "closed").order("name")
        : Promise.resolve({ data: [] as { id: string; name: string }[] }),
      isGlobal
        ? supabase.from("industry_groups").select("id, name").neq("status", "closed").order("name")
        : Promise.resolve({ data: [] as { id: string; name: string }[] }),
      // A Circle Host is given for a Circle.
      isGlobal
        ? supabase.from("circles").select("id, name, village_id").neq("status", "closed").order("name")
        : Promise.resolve({ data: [] as { id: string; name: string; village_id: string }[] }),
    ]);

  // What is actually true about this person's access, said in words.
  //
  // Everything on this screen was a control and none of it was an
  // answer: Status, Plan and a Complimentary box, three fields that
  // between them decide nothing on their own. A Global Admin reading
  // "Plan: Member" took it to mean somebody had not subscribed and had
  // no access, when the global_admin role was carrying their membership
  // the whole time and unticking the box changed nothing.
  const held = (roles ?? []).map((r) => r.role as string);
  const carrying = held.filter((r) => ROLES_THAT_CARRY_MEMBERSHIP.includes(r));
  const inPlace = STATUSES_IN_PLACE.includes(member.status);

  let openness: string;
  let because: string;
  if (!inPlace) {
    openness = "Closed";
    because =
      member.status === "invited"
        ? "Invited and not started. They have their profile and nothing else until a membership begins."
        : `Marked ${member.status}. Nothing on the member side opens for them, whatever the plan says. Put the status back to open it again.`;
  } else if (member.plan === "paid") {
    openness = "Open";
    because = "They pay for it.";
  } else if (member.complimentary) {
    openness = "Open";
    because = member.complimentary_reason
      ? `Complimentary, given by hand. Reason on file: ${member.complimentary_reason}`
      : "Complimentary, given by hand, with no reason on file.";
  } else if (carrying.length) {
    openness = "Open";
    because = `The ${carrying.map((r) => say(roleLabel, r)).join(" and ")} role carries membership on its own. The Complimentary box below does not decide this, and unticking it changes nothing. End the role on the Leadership page to take the access away.`;
  } else {
    openness = "Closed";
    because =
      "No subscription, and nothing given by hand. They have their profile and the checkout.";
  }

  const lastPayment =
    ((payment?.data ?? []) as {
      amount_cents: number;
      currency: string;
      status: string;
      created_at: string;
    }[])[0] ?? null;

  const sub =
    (subscription?.data as {
      status: string;
      current_period_end: string | null;
      cancel_at: string | null;
    } | null) ?? null;

  const asDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // A full Circle was still listed here and still selectable, and
  // updateMember wrote circle_id with no check at all, so this was one of
  // the two paths that overfilled a Circle. The approval screen already
  // filtered; this one did not. The member's own Circle stays in the list
  // whatever its count, so saving the form does not silently move them.
  const options = (circles ?? [])
    .filter(
      (c) => (c.places_left as number) > 0 || c.circle_id === member.circle_id
    )
    .map((c) => ({
      id: c.circle_id as string,
      name: c.name as string,
      places_left: c.places_left as number,
    }));

  const circleName = (circles ?? []).find((c) => c.circle_id === member.circle_id)?.name as string | undefined;
  const planWord = member.plan === "paid" ? "Paid" : member.complimentary ? "Complimentary" : "Member";
  const roleWords = held.map((r) => say(roleLabel, r));

  // Only what they filled in, then one line naming what is still empty,
  // rather than a column of "Not given".
  const about: [string, string][] = (
    [
      ["Business", member.business_name],
      ["Industry", member.industry],
      ["Can help with", member.can_help_with],
      ["Looking for", member.looking_for],
    ] as [string, string | null][]
  ).filter((row): row is [string, string] => Boolean(row[1]));
  const lists: [string, string[]][] = (
    [
      ["Nationalities", member.nationalities ?? []],
      ["Languages", member.languages ?? []],
    ] as [string, string[]][]
  ).filter(([, v]) => v.length > 0);
  const empty = [
    !member.phone && "phone",
    !member.business_name && "business",
    !member.industry && "industry",
    !(member.nationalities ?? []).length && "nationalities",
    !(member.languages ?? []).length && "languages",
    !member.can_help_with && "what they can help with",
    !member.looking_for && "what they are looking for",
  ].filter(Boolean) as string[];
  const phoneDigits = (member.phone ?? "").replace(/[^0-9]/g, "");

  return (
    <main className="wrap">
      <Crumbs trail={[["Members", base], [member.full_name]]} />

      <section className="am-hero">
        <Av name={member.full_name} src={member.avatar_url ?? null} />
        <div className="am-hero-t">
          <h1>{member.full_name}</h1>
          <p>{member.headline || member.business_name || "Member"}</p>
          <div className="am-pills">
            <span className={`am-pill ${inPlace ? "ok" : "off"}`}>
              <i />
              {say(memberStatusLabel, member.status)}
            </span>
            {village?.name ? (
              <span className="am-pill">
                <Ic name="pin" />
                {village.name} Village
              </span>
            ) : null}
            <span className={`am-pill ${member.circle_id ? "" : "warn"}`}>
              <Ic name="rings" />
              {circleName ?? (member.circle_id ? "In a Circle" : "Not in a Circle")}
            </span>
            <span className="am-pill">
              <Ic name="card" />
              {planWord}
            </span>
            {roleWords.map((r) => (
              <span className="am-pill role" key={r}>
                <Ic name="shield" />
                {r}
              </span>
            ))}
          </div>
        </div>
        <div className="am-act">
          <Link className="btn btn-ghost" href={`/messages/${id}`}>
            <Ic name="chat" />
            Message
          </Link>
          <Link className="btn btn-ghost" href={`/members/${id}`}>
            {profileOf(member.full_name)}
            <Ic name="arrowr" />
          </Link>
          {isGlobal && base === "/global/members" && !(roles ?? []).some((r) => r.role === "global_admin") ? (
            <Link className="btn btn-ghost" href={`/global/members/${id}/sign-in-as`}>
              <Ic name="user" />
              Sign in as {member.full_name.split(" ")[0]}
            </Link>
          ) : null}
        </div>
      </section>

      <div className={`am-verdict ${openness === "Open" ? "open" : "closed"}`}>
        <span className="am-verdict-ic">
          <Ic name={openness === "Open" ? "check" : "lock"} />
        </span>
        <div>
          <b>Member side {openness.toLowerCase()}</b>
          <p>{because}</p>
        </div>
      </div>

      {done ? <div className="flag ok" style={{ marginBottom: 16 }}>Saved.</div> : null}

      <div className="am-grid">
        <div className="am-col">
          <section className="am-card">
            <h3>Contact</h3>
            <div className="am-contact">
              <a href={`mailto:${member.email}`}>
                <span className="am-ic">
                  <Ic name="mail" />
                </span>
                <span>
                  <small>Email</small>
                  <b>{member.email}</b>
                </span>
              </a>
              {member.phone ? (
                <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer">
                  <span className="am-ic">
                    <Ic name="phone" />
                  </span>
                  <span>
                    <small>Phone and WhatsApp</small>
                    <b>{member.phone}</b>
                  </span>
                </a>
              ) : null}
            </div>
          </section>

          <section className="am-card">
            <h3>About them</h3>
            {about.length || lists.length ? (
              <dl className="am-dl">
                {about.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
                {lists.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd className="am-chips">
                      {v.map((x) => (
                        <i key={x}>{x}</i>
                      ))}
                    </dd>
                  </div>
                ))}
                <div>
                  <dt>Joined</dt>
                  <dd>{member.joined_on ? readableDate(member.joined_on) : "Not recorded"}</dd>
                </div>
              </dl>
            ) : (
              <p className="am-none">They have not filled in their profile yet.</p>
            )}
            {empty.length && (about.length || lists.length) ? (
              <p className="am-missing">
                <Ic name="info" />
                Not filled in yet: {empty.join(", ")}.
              </p>
            ) : null}
          </section>
        </div>

        <div className="am-col">
          {isGlobal ? (
            <section className="am-card">
              <h3>Billing</h3>
              <dl className="am-dl">
                <div>
                  <dt>Subscription</dt>
                  <dd>
                    {sub
                      ? `${sub.status}${
                          sub.current_period_end
                            ? `, next payment ${asDate(sub.current_period_end)}`
                            : ", no renewal date recorded"
                        }${sub.cancel_at ? `, cancelling on ${asDate(sub.cancel_at)}` : ""}`
                      : "Never subscribed"}
                  </dd>
                </div>
                <div>
                  <dt>Last payment</dt>
                  <dd>
                    {lastPayment
                      ? `${money(lastPayment.amount_cents, lastPayment.currency)} on ${asDate(
                          lastPayment.created_at
                        )}, ${lastPayment.status}`
                      : "None on record"}
                  </dd>
                </div>
              </dl>
            </section>
          ) : null}

          {isGlobal ? (
            <section className="am-card">
              <h3>Roles</h3>
              {(roles ?? []).length ? (
                <div className="am-roles">
                  {(roles ?? []).map((r) => (
                    <div className="am-role" key={r.id}>
                      <span className="am-ic">
                        <Ic name="shield" />
                      </span>
                      <span className="am-role-t">
                        <b>{say(roleLabel, r.role)}</b>
                        <small>
                          {[
                            r.scope === "global"
                              ? "Every Village"
                              : r.scope === "circle"
                                ? `${(allCircles ?? []).find((c) => c.id === r.scope_id)?.name ?? "A Circle"}`
                                : r.role === "circle_host"
                                  ? `${(allVillages ?? []).find((v) => v.id === r.scope_id)?.name ?? "A"} Village, no Circle chosen`
                                  : r.scope === "pod"
                                ? `${(allPods ?? []).find((p) => p.id === r.scope_id)?.name ?? "A Pod"}, every Village`
                                : r.scope === "group"
                                  ? `${(allGroups ?? []).find((g) => g.id === r.scope_id)?.name ?? "An Industry Group"}, every Village`
                                  : `${(allVillages ?? []).find((v) => v.id === r.scope_id)?.name ?? "A"} Village`,
                            r.starts_on ? `since ${readableDate(r.starts_on)}` : null,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </small>
                      </span>
                      <EndRole roleId={r.id} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="am-none">No role. An ordinary member.</p>
              )}
              <MemberRoleForm
                profileId={id}
                villages={allVillages ?? []}
                pods={allPods ?? []}
                groups={allGroups ?? []}
                circles={allCircles ?? []}
                homeVillageId={member.village_id ?? null}
                held={held}
              />
            </section>
          ) : null}

          <MemberForm
            base={base}
            id={id}
            circles={options}
            circleId={member.circle_id}
            status={member.status}
            plan={member.plan}
            complimentary={Boolean(member.complimentary)}
            complimentaryReason={member.complimentary_reason ?? null}
          />
        </div>
      </div>
    </main>
  );
}
