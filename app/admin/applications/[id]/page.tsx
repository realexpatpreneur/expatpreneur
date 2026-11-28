import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, nationalityMix, NATIONALITY_LIMIT } from "@/lib/access";
import { ApproveForm, WaitlistForm, DeclineForm, RecommendForm } from "./decision-forms";
import { Crumbs } from "@/components/crumbs";
import { Av } from "@/components/bits";

const doneText: Record<string, string> = {
  approved:
    "Approved. The invitation email is on its way, and the profile is ready.",
  waitlisted: "Moved to the waitlist.",
  declined: "Decision recorded.",
};

export default async function ApplicationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { id } = await params;
  const { done } = await searchParams;

  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data: application } = await supabase
    .from("applications")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!application) notFound();

  const villageId = application.village_id as string | null;

  const [{ data: village }, { data: members }, { data: circles }, { data: settings }, { data: over }] =
    await Promise.all([
      villageId
        ? supabase.from("villages").select("name").eq("id", villageId).maybeSingle()
        : Promise.resolve({ data: null }),
      villageId
        ? supabase
            .from("member_records")
            .select("nationalities")
            .eq("village_id", villageId)
            .in("status", ["active", "onboarding"])
        : Promise.resolve({ data: [] }),
      villageId
        ? supabase
            .from("circle_capacity")
            .select("circle_id, name, places_left")
            .eq("village_id", villageId)
        : Promise.resolve({ data: [] }),
      supabase.from("settings").select("key, value"),
      // The same function the trigger in 0084 uses, so the screen and the
      // rule cannot disagree. It was 0.3 hardcoded in lib/access.ts here
      // while /admin/mix and /admin read settings.nationality_limit, and
      // nothing anywhere read nationality_from_size, so a two person
      // Village would have shown a hundred percent and a warning.
      villageId
        ? supabase.rpc("nationality_over_the_limit", {
            p_village: villageId,
            p_nationalities: application.nationalities ?? [],
          })
        : Promise.resolve({ data: null }),
    ]);

  const values = Object.fromEntries(
    ((settings ?? []) as { key: string; value: string }[]).map((x) => [x.key, x.value])
  );
  const limitPercent = Number(values.nationality_limit ?? 30);

  // Internal balance check. This never leaves the admin workspace.
  const mix = nationalityMix(members ?? []);
  const total = (members ?? []).length;
  const applicantNats: string[] = application.nationalities ?? [];
  const checks = applicantNats.map((nat) => {
    const now = mix.get(nat) ?? 0;
    const after = total + 1 === 0 ? 0 : (now + 1) / (total + 1);
    return { nat, now, share: after, over: after > NATIONALITY_LIMIT };
  });
  // "You can still approve." was true and is not any more. 0084 refuses
  // it, and the Global team is the way through.
  const warning = over
    ? `Approving takes ${over} above ${limitPercent} percent of this Village, so it is refused. Recommend it to the Global team and they can decide.`
    : null;

  const answers = (application.answers ?? {}) as Record<string, string | string[]>;
  const text = (key: string) => {
    const value = answers[key];
    if (Array.isArray(value)) return value.join("; ") || "Not given";
    return value || "Not given";
  };

  const openCircles = (circles ?? [])
    .filter((c) => (c.places_left ?? 0) > 0)
    .map((c) => ({
      id: c.circle_id as string,
      name: c.name as string,
      places_left: c.places_left as number,
    }));

  const decided = ["approved", "declined"].includes(application.status);

  return (
    <main className="wrap">
      <Crumbs trail={[["Invitation requests", "/admin/applications"], [application.full_name]]} />
      <section className="biz-hero person-hero">
        <Av name={application.full_name} />
        <div className="biz-hero-t">
          <span className="tile-kicker">
            {[
              application.status.replace("_", " "),
              village?.name ? `${village.name} Village` : "No Village chosen",
              application.scope === "both"
                ? "wants the Global Village too"
                : application.scope === "global"
                  ? "Global Village only"
                  : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <h1>{application.full_name}</h1>
          <p>
            {application.city}
            {application.country ? `, ${application.country}` : ""} · {application.email}
          </p>
        </div>
      </section>
      {done && doneText[done] ? (
        <div className="flag ok" style={{ marginBottom: 16 }}>{doneText[done]}</div>
      ) : null}

      <section className="sec">
        <div className="gside">
          <div className="panel">
            <h3>What they told us</h3>
            <dl className="kv">
              <dt>Business</dt>
              <dd>{application.business_name || "Not given"}</dd>
              <dt>Industry</dt>
              <dd>{application.industry || "Not given"}</dd>
              <dt>Phone</dt>
              <dd>{application.phone || "Not given"}</dd>
              <dt>Nationalities</dt>
              <dd>{applicantNats.join(", ") || "Not given"}</dd>
              <dt>Languages</dt>
              <dd>{(application.languages ?? []).join(", ") || "Not given"}</dd>
              <dt>Role</dt>
              <dd>{text("role")}</dd>
              <dt>Stage</dt>
              <dd>{text("stage")}</dd>
              <dt>Lived in</dt>
              <dd>{text("lived_in")}</dd>
              <dt>Website or LinkedIn</dt>
              <dd>{text("link")}</dd>
              <dt>About the business</dt>
              <dd>{text("about_business")}</dd>
              <dt>Biggest challenge</dt>
              <dd>{text("challenge")}</dd>
              <dt>Why they want to join</dt>
              <dd>{text("why_join")}</dd>
              <dt>What they could give</dt>
              <dd>{text("contribute")}</dd>
              <dt>Looking for</dt>
              <dd>{text("looking_for")}</dd>
              <dt>Can help with</dt>
              <dd>{text("can_help_with")}</dd>
              <dt>Shared with the Village</dt>
              <dd>{text("share_answers")}</dd>
              <dt>What resonates</dt>
              <dd>{text("resonate")}</dd>
              <dt>In person gatherings</dt>
              <dd>{text("attend")}</dd>
              <dt>Code of Conduct</dt>
              <dd>{text("code_of_conduct")}</dd>
              <dt>Terms and privacy</dt>
              <dd>{text("conduct")}</dd>
              <dt>How they heard about us</dt>
              <dd>{text("heard_about")}</dd>
              <dt>Referred by</dt>
              <dd>{text("referrer")}</dd>
            </dl>

            {answers.offers_admin === "Yes" || answers.city_entrepreneurs ? (
              <>
                <h3 style={{ marginTop: 20 }}>No Village in their city</h3>
                <dl className="kv" style={{ marginTop: 8 }}>
                  <dt>Expat entrepreneurs they know there</dt>
                  <dd>{text("city_entrepreneurs")}</dd>
                  <dt>English used there</dt>
                  <dd>{text("city_english")}</dd>
                  <dt>Offered to be Local Admin</dt>
                  <dd>{text("offers_admin")}</dd>
                  {answers.offers_admin === "Yes" ? (
                    <>
                      <dt>Years in the city</dt>
                      <dd>{text("la_years")}</dd>
                      <dt>Hours a month</dt>
                      <dd>{text("la_hours")}</dd>
                      <dt>Community experience</dt>
                      <dd>{text("la_experience")}</dd>
                      <dt>Why them</dt>
                      <dd>{text("la_why")}</dd>
                      <dt>Who could run it with them</dt>
                      <dd>{text("la_partner")}</dd>
                    </>
                  ) : null}
                </dl>
              </>
            ) : null}
          </div>

          <div className="stack">
            <div className="panel panel-wash">
              <h3>Village balance</h3>
              <p className="muted small">
                Internal only. No Village goes above {limitPercent} percent of
                one nationality, and an approval that would is refused. This is
                never mentioned to applicants or members.
              </p>
              {total === 0 ? (
                <p className="muted small">
                  No members in this Village yet, so nothing to balance.
                </p>
              ) : (
                <ul className="plain">
                  {checks.map((c) => (
                    <li key={c.nat}>
                      {c.nat}: {c.now} of {total} now, {Math.round(c.share * 100)}{" "}
                      percent after approval
                      {c.over ? " (over the limit)" : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {decided ? (
              <div className="panel">
                <h3>Decided</h3>
                <p className="muted small">
                  This request was {application.status}. Nothing further to do
                  here.
                </p>
                {application.status === "approved" &&
                application.invite_expires_at ? (
                  <p className="muted small" style={{ marginTop: 8 }}>
                    {new Date(application.invite_expires_at) > new Date()
                      ? `Their invitation stands until ${new Date(
                          application.invite_expires_at
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}.`
                      : "Their invitation has run out. They can ask for a new link from the status page without applying again."}
                    {application.invites_sent > 1
                      ? ` ${application.invites_sent} links sent.`
                      : ""}
                  </p>
                ) : null}
              </div>
            ) : (
              <>
                <ApproveForm
                  id={id}
                  circles={openCircles}
                  warning={warning}
                  isGlobal={admin.isGlobal}
                />
                <RecommendForm id={id} />
                <WaitlistForm id={id} />
                <DeclineForm id={id} />
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}