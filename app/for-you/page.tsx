import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid, timeAgo } from "@/lib/member";
import { placeText } from "@/lib/events";
import { profileOf } from "@/lib/names";

export const metadata = { title: "For you, ExpatPreneurs Global" };

const overlap = (a: string[] | null, b: string[] | null) =>
  (a ?? []).filter((item) =>
    (b ?? []).some((other) => other.toLowerCase() === item.toLowerCase())
  );

export default async function ForYouPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  const { show = "people" } = await searchParams;
  const member = await requireMember("/for-you");
  const supabase = await createClient();

  const { data: mine } = await supabase
    .from("profiles")
    .select("industry, markets_known, lived_in, languages, looking_for, can_help_with")
    .eq("id", member.id)
    .maybeSingle();

  const myMarkets = [...(mine?.markets_known ?? []), ...(mine?.lived_in ?? [])];

  // Everything below runs as this member, so the access rules do the
  // narrowing: a free member sees their own Village, a Village Member sees the
  // network. Nothing here reaches further than the Directory already does.
  const [
    { data: people },
    { data: villages },
    { data: asks },
    { data: marketPosts },
    { data: jobs },
    { data: events },
    { data: pods },
    { data: myGroups },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, headline, business_name, industry, markets_known, lived_in, village_id, avatar_url")
      .eq("status", "active")
      .neq("id", member.id)
      // Honouring the same switch as the Directory: somebody who asked
      // not to be found outside their Village is not suggested outside it
      // either. Until now nothing anywhere read that column.
      .or(
        member.village_id
          ? `village_id.eq.${member.village_id},findable_elsewhere.is.true`
          : "findable_elsewhere.is.true"
      )
      .limit(150),
    supabase.from("villages").select("id, name"),
    supabase
      .from("asks")
      .select("id, title, body, kind, category, author_id, village_id, created_at")
      .eq("status", "open")
      .neq("author_id", member.id)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("market_posts")
      .select("id, title, country, city, industry, author_id, created_at")
      .eq("status", "open")
      .neq("author_id", member.id)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("jobs")
      .select("id, title, location, remote, kind, created_at")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("events")
      .select("id, slug, title, starts_at, ends_at, timezone, venue, is_online, village_id")
      .eq("status", "published")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(20),
    supabase
      .from("pods")
      .select("id, slug, name, purpose, cadence, village_id, status")
      .eq("status", "forming")
      .limit(10),
    supabase.from("group_members").select("group_id").eq("profile_id", member.id),
  ]);

  const villageName = (id: string | null) =>
    villages?.find((v) => v.id === id)?.name ?? "";

  // Why somebody is worth meeting, in the member's own words rather than a
  // score they cannot see.
  const suggestions = (people ?? [])
    .map((person) => {
      const reasons: string[] = [];

      if (
        mine?.industry &&
        person.industry &&
        person.industry.toLowerCase() === mine.industry.toLowerCase()
      ) {
        reasons.push(`Also in ${person.industry}`);
      }

      // Someone who knows a country and has lived there is counted once.
      const markets = [
        ...new Set(overlap([...(person.markets_known ?? []), ...(person.lived_in ?? [])], myMarkets)),
      ];
      if (markets.length) {
        reasons.push(`Knows ${markets.slice(0, 2).join(" and ")}`);
      }

      if (person.village_id !== member.village_id && person.village_id) {
        reasons.push(`In ${villageName(person.village_id)}`);
      }

      return { person, reasons };
    })
    .filter((row) => row.reasons.length > 0)
    .sort((a, b) => b.reasons.length - a.reasons.length)
    .slice(0, 9);

  // An opening is worth showing when it touches something the member said
  // about themselves.
  const asksForMe = (asks ?? []).filter((ask) => {
    const text = `${ask.title} ${ask.body} ${ask.category ?? ""}`.toLowerCase();
    return (
      (mine?.industry && text.includes(mine.industry.toLowerCase())) ||
      myMarkets.some((m) => m && text.includes(m.toLowerCase())) ||
      ask.village_id === member.village_id
    );
  });

  const marketsForMe = (marketPosts ?? []).filter((post) =>
    myMarkets.some(
      (m) =>
        m &&
        (post.country?.toLowerCase().includes(m.toLowerCase()) ||
          post.city?.toLowerCase().includes(m.toLowerCase()))
    ) ||
    (mine?.industry &&
      post.industry?.toLowerCase() === mine.industry.toLowerCase())
  );

  // Every Village member this page could suggest who is not suggested yet,
  // so a page with one good match still has people on it.
  const suggestedIds = new Set(suggestions.map((s) => s.person.id));
  const nearby = (people ?? [])
    .filter((p) => !suggestedIds.has(p.id) && p.village_id === member.village_id)
    .slice(0, 6);

  // What the matching reads, and what is still missing from the profile.
  const signals: { label: string; values: string[] }[] = [
    { label: "Industry", values: mine?.industry ? [mine.industry] : [] },
    { label: "Markets you know", values: mine?.markets_known ?? [] },
    { label: "Where you have lived", values: mine?.lived_in ?? [] },
  ];
  const missing = signals.filter((s) => s.values.length === 0).map((s) => s.label.toLowerCase());

  const openings = asksForMe.length + marketsForMe.length;
  const tabs = [
    ["people", "People", suggestions.length],
    ["openings", "Openings", openings],
    ["how", "How it works", null],
  ] as const;

  const reasonIcon = (reason: string) =>
    reason.startsWith("Also in") ? "briefcase" : reason.startsWith("Knows") ? "globe" : "pin";

  const day = (iso: string, zone: string | null) => {
    const d = new Date(iso);
    const tz = (() => {
      try {
        new Intl.DateTimeFormat("en-GB", { timeZone: zone ?? "UTC" });
        return zone ?? "UTC";
      } catch {
        return "UTC";
      }
    })();
    return {
      month: d.toLocaleDateString("en-GB", { month: "short", timeZone: tz }),
      date: d.toLocaleDateString("en-GB", { day: "numeric", timeZone: tz }),
    };
  };

  return (
    <WorkspaceShell kind="member" nav="/for-you">
      <section className="fy-hero">
        <div className="fy-hero-t">
          <span className="fy-kicker">
            <Ic name="sparkle" />
            Picked from your profile
          </span>
          <h1>For you</h1>
          <p>
            People worth meeting and openings worth answering, matched on what
            you told us about your work and the places you know.
          </p>
          <div className="fy-signals">
            {[...new Set(signals.flatMap((s) => s.values.slice(0, 3)))].slice(0, 6).map((v) => (
              <i key={v}>{v}</i>
            ))}
            <Link href="/settings">{missing.length ? "Add more" : "Change"}</Link>
          </div>
        </div>
        <div className="fy-stats">
          <Link href="/for-you?show=people" className={show === "people" ? "on" : ""}>
            <b>{suggestions.length}</b>
            <span>{suggestions.length === 1 ? "person to meet" : "people to meet"}</span>
          </Link>
          <Link href="/for-you?show=openings" className={show === "openings" ? "on" : ""}>
            <b>{openings}</b>
            <span>{openings === 1 ? "opening for you" : "openings for you"}</span>
          </Link>
          <Link href="/for-you?show=openings" className="">
            <b>{(events ?? []).length}</b>
            <span>{(events ?? []).length === 1 ? "event coming up" : "events coming up"}</span>
          </Link>
        </div>
      </section>

      <div className="tabs fy-tabs">
        {tabs.map(([key, label, count]) => (
          <Link className={`chip ${show === key ? "chip-mint" : ""}`} href={`/for-you?show=${key}`} key={key}>
            {label}
            {count ? <em className="fy-n">{count}</em> : null}
          </Link>
        ))}
      </div>

      {show === "people" ? (
        <>
          {suggestions.length === 0 ? (
            <div className="fy-empty">
              <span className="fy-empty-ic">
                <Ic name="users" />
              </span>
              <h3>Nobody to suggest yet</h3>
              <p>
                Suggestions come from your industry, the markets you know and where
                you have lived. Add those and this page fills up.
              </p>
              <Link className="btn btn-primary" href="/settings">
                Fill in your profile
              </Link>
            </div>
          ) : (
            <div className="fy-grid">
              {suggestions.map(({ person, reasons }) => (
                <article className="fy-card" key={person.id}>
                  <div className="fy-band" aria-hidden />
                  <Link className="fy-face" href={`/members/${person.id}`}>
                    <Av name={person.full_name} src={person.avatar_url ?? null} />
                  </Link>
                  <div className="fy-body">
                    <Link className="fy-name" href={`/members/${person.id}`}>
                      {person.full_name}
                    </Link>
                    <p className="fy-line">
                      {person.headline || person.business_name || villageName(person.village_id) || "Member"}
                    </p>
                    <ul className="fy-why">
                      {reasons.map((reason) => (
                        <li key={reason}>
                          <Ic name={reasonIcon(reason)} />
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="fy-act">
                    <Link className="btn btn-primary btn-sm" href={`/messages/${person.id}`}>
                      <Ic name="chat" />
                      Message
                    </Link>
                    <Link className="btn btn-ghost btn-sm" href={`/members/${person.id}`}>
                      {profileOf(person.full_name)}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {missing.length && suggestions.length ? (
            <div className="fy-tip">
              <Ic name="sparkle" />
              <p>
                Add {missing.join(" and ")} to your profile and you will see more people here.
              </p>
              <Link className="btn btn-ghost btn-sm" href="/settings">
                Add them
              </Link>
            </div>
          ) : null}

          {nearby.length ? (
            <section className="fy-more">
              <div className="fy-head">
                <h2>Also in {member.villageName ? `${member.villageName} Village` : "your Village"}</h2>
                <Link href="/directory">The Directory</Link>
              </div>
              <div className="fy-people">
                {nearby.map((p) => (
                  <Link className="fy-person" href={`/members/${p.id}`} key={p.id}>
                    <Av name={p.full_name} src={p.avatar_url ?? null} />
                    <span>
                      <b>{p.full_name}</b>
                      <small>{p.headline || p.business_name || p.industry || "Member"}</small>
                    </span>
                    <Ic name="arrowr" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {isPaid(member) ? null : (
            <div className="fy-upsell">
              <span className="fy-empty-ic">
                <Ic name="globe" />
              </span>
              <div>
                <h3>These are people in your own Village</h3>
                <p>
                  With Village Membership the same page suggests people in every
                  Village, which is where the markets you do not know yet are.
                </p>
              </div>
              <Link className="btn btn-ghost" href="/upgrade">
                See Village Membership
              </Link>
            </div>
          )}
        </>
      ) : null}

      {show === "openings" ? (
        <div className="fy-board">
          <div className="fy-col">
            <section className="fy-box">
              <div className="fy-head">
                <h2>
                  <span className="fy-hic tone-pink">
                    <Ic name="hand" />
                  </span>
                  Asks you could answer
                </h2>
                <Link href="/my-village">Ask &amp; Offer</Link>
              </div>
              {asksForMe.length === 0 ? (
                <p className="fy-none">Nothing open that touches what you do. New Asks land here first.</p>
              ) : (
                <div className="fy-rows">
                  {asksForMe.slice(0, 6).map((ask) => (
                    <Link className="fy-row" href={`/village/${ask.id}`} key={ask.id}>
                      <span className={`fy-tag ${ask.kind === "offer" ? "offer" : "ask"}`}>
                        {ask.kind === "offer" ? "Offer" : "Ask"}
                      </span>
                      <span className="fy-row-t">
                        <b>{ask.title}</b>
                        <small>
                          {[ask.category, villageName(ask.village_id), timeAgo(ask.created_at)].filter(Boolean).join(" · ")}
                        </small>
                      </span>
                      <Ic name="arrowr" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="fy-box">
              <div className="fy-head">
                <h2>
                  <span className="fy-hic tone-blue">
                    <Ic name="globe" />
                  </span>
                  Questions about markets you know
                </h2>
                <Link href="/market-exploration">Explore markets</Link>
              </div>
              {marketsForMe.length === 0 ? (
                <p className="fy-none">Nobody is asking about your markets right now.</p>
              ) : (
                <div className="fy-rows">
                  {marketsForMe.slice(0, 6).map((post) => (
                    <Link className="fy-row" href={`/market-exploration/${post.id}`} key={post.id}>
                      <span className="fy-tag place">{post.country}</span>
                      <span className="fy-row-t">
                        <b>{post.title}</b>
                        <small>{[post.city, timeAgo(post.created_at)].filter(Boolean).join(" · ")}</small>
                      </span>
                      <Ic name="arrowr" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="fy-col">
            <section className="fy-box">
              <div className="fy-head">
                <h2>
                  <span className="fy-hic tone-sun">
                    <Ic name="cal" />
                  </span>
                  Coming up
                </h2>
                <Link href="/events">Events</Link>
              </div>
              {(events ?? []).length === 0 ? (
                <p className="fy-none">Nothing on the calendar you can get to yet.</p>
              ) : (
                <div className="fy-rows">
                  {(events ?? []).slice(0, 4).map((event) => {
                    const d = day(event.starts_at, event.timezone);
                    return (
                      <Link className="fy-row" href={`/events/${event.slug}`} key={event.id}>
                        <span className="fy-date">
                          <small>{d.month}</small>
                          <b>{d.date}</b>
                        </span>
                        <span className="fy-row-t">
                          <b>{event.title}</b>
                          <small>{villageName(event.village_id) || placeText(event)}</small>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {(pods ?? []).length ? (
              <section className="fy-box">
                <div className="fy-head">
                  <h2>
                    <span className="fy-hic tone-mint">
                      <Ic name="rings" />
                    </span>
                    Pods forming
                  </h2>
                  <Link href="/pods">Pods</Link>
                </div>
                <div className="fy-rows">
                  {(pods ?? []).slice(0, 4).map((pod) => (
                    <Link className="fy-row" href={`/pods/${pod.slug}`} key={pod.id}>
                      <span className="fy-row-t">
                        <b>{pod.name}</b>
                        <small>{[pod.purpose, pod.cadence].filter(Boolean).join(" · ")}</small>
                      </span>
                      <Ic name="arrowr" />
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {(jobs ?? []).length ? (
              <section className="fy-box">
                <div className="fy-head">
                  <h2>
                    <span className="fy-hic tone-ink">
                      <Ic name="briefcase" />
                    </span>
                    Who is hiring
                  </h2>
                  <Link href="/jobs">Jobs</Link>
                </div>
                <div className="fy-rows">
                  {(jobs ?? []).slice(0, 4).map((job) => (
                    <Link className="fy-row" href={`/jobs/${job.id}`} key={job.id}>
                      <span className="fy-row-t">
                        <b>{job.title}</b>
                        <small>{[job.remote ? "Remote" : job.location, timeAgo(job.created_at)].filter(Boolean).join(" · ")}</small>
                      </span>
                      <Ic name="arrowr" />
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}

      {show === "how" ? (
        <>
          <ol className="fy-steps">
            <li>
              <span className="fy-hic tone-blue">
                <Ic name="user" />
              </span>
              <b>You tell us</b>
              <p>Your industry, the markets you know and where you have lived, on your profile.</p>
            </li>
            <li>
              <span className="fy-hic tone-mint">
                <Ic name="rings" />
              </span>
              <b>We look for overlap</b>
              <p>Members who share one of those, and Asks or market questions that mention them.</p>
            </li>
            <li>
              <span className="fy-hic tone-sun">
                <Ic name="sparkle" />
              </span>
              <b>Each card says why</b>
              <p>No hidden score. Every suggestion names the reason it is there.</p>
            </li>
          </ol>

          <div className="fy-how">
            <section className="fy-box">
              <div className="fy-head">
                <h2>What the matching reads</h2>
                <Link href="/settings">Change any of this</Link>
              </div>
              <dl className="fy-dl">
                {signals.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd>
                      {s.values.length ? (
                        s.values.map((v) => <i key={v}>{v}</i>)
                      ) : (
                        <Link className="fy-add" href="/settings">
                          <Ic name="plus" />
                          Add
                        </Link>
                      )}
                    </dd>
                  </div>
                ))}
                <div>
                  <dt>Groups you are in</dt>
                  <dd>{(myGroups ?? []).length}</dd>
                </div>
              </dl>
            </section>

            <div className="fy-col">
              <div className="fy-note">
                <span className="fy-hic tone-ink">
                  <Ic name="eye" />
                </span>
                <div>
                  <b>What it does not do</b>
                  <p>It never tracks what you read or whose profile you open.</p>
                </div>
              </div>
              <div className="fy-note">
                <span className="fy-hic tone-ink">
                  <Ic name="lock" />
                </span>
                <div>
                  <b>Who can see you here</b>
                  <p>Only the people who can already see you in the Directory.</p>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </WorkspaceShell>
  );
}
