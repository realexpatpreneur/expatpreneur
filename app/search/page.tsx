import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { whenText } from "@/lib/events";
import { KindMark } from "@/components/tile";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";

export const metadata = { title: "Search, ExpatPreneurs Global" };

type Hit = {
  href: string;
  title: string;
  line: string;
  where: string;
  face?: string | null;
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  await requireMember("/search");
  const supabase = await createClient();
  const term = q.trim();

  // Every query runs as the member, so the access rules do the filtering.
  // Nothing appears here that they could not open anyway.
  const hits: Hit[] = [];

  const [{ count: people }, { count: bizCount }, { count: eventCount }, { count: courseCount }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("status", "active"),
      supabase.from("businesses").select("slug", { count: "exact", head: true }),
      supabase
        .from("events")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .gte("starts_at", new Date().toISOString()),
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
    ]);
  // What is in the network right now, shown beside the search box.
  const SHELF: [string, number, string, string, Tone][] = [
    ["/directory", people ?? 0, (people ?? 0) === 1 ? "member" : "members", "users", "blue"],
    ["/businesses", bizCount ?? 0, (bizCount ?? 0) === 1 ? "business" : "businesses", "briefcase", "sun"],
    ["/events", eventCount ?? 0, (eventCount ?? 0) === 1 ? "event coming up" : "events coming up", "cal", "pink"],
    ["/learning", courseCount ?? 0, (courseCount ?? 0) === 1 ? "course" : "courses", "book", "mint"],
  ];

  // Before anything is typed, the page shows what is new: the latest
  // members, the next events, and the latest asks and offers.
  const [freshPeople, freshEvents, freshPosts] =
    term.length === 0
      ? await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, headline, business_name, avatar_url")
            .eq("status", "active")
            .order("created_at", { ascending: false })
            .limit(4)
            .then((r) => r.data ?? []),
          supabase
            .from("events")
            .select("slug, title, starts_at, ends_at, timezone, venue")
            .eq("status", "published")
            .gte("starts_at", new Date().toISOString())
            .order("starts_at")
            .limit(3)
            .then((r) => r.data ?? []),
          supabase
            .from("asks")
            .select("id, title, kind, created_at")
            .eq("status", "open")
            .order("created_at", { ascending: false })
            .limit(4)
            .then((r) => r.data ?? []),
        ])
      : [[], [], []];

  if (term.length >= 2) {
    const like = `%${term}%`;

    const [
      people,
      businesses,
      posts,
      markets,
      events,
      resources,
      courses,
      pathways,
      groups,
      jobs,
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, headline, business_name, industry, avatar_url")
        .eq("status", "active")
        .or(
          `full_name.ilike.${like},headline.ilike.${like},business_name.ilike.${like},industry.ilike.${like},can_help_with.ilike.${like}`
        )
        .limit(8),
      supabase
        .from("businesses")
        .select("slug, name, tagline, industry")
        .or(`name.ilike.${like},tagline.ilike.${like},industry.ilike.${like}`)
        .limit(6),
      supabase
        .from("asks")
        .select("id, title, body, kind, status")
        .or(`title.ilike.${like},body.ilike.${like}`)
        .limit(6),
      supabase
        .from("market_posts")
        .select("id, title, country, industry")
        .or(`title.ilike.${like},country.ilike.${like},industry.ilike.${like}`)
        .limit(6),
      supabase
        .from("events")
        .select("slug, title, starts_at, ends_at, timezone, venue")
        .eq("status", "published")
        .or(`title.ilike.${like},description.ilike.${like},venue.ilike.${like}`)
        .limit(6),
      supabase
        .from("resources")
        .select("id, title, description, url, kind")
        .or(`title.ilike.${like},description.ilike.${like}`)
        .limit(6),
      supabase
        .from("courses")
        .select("slug, title, summary")
        .eq("status", "published")
        .or(`title.ilike.${like},summary.ilike.${like}`)
        .limit(4),
      supabase
        .from("market_pathways")
        .select("slug, title, country, summary")
        .eq("status", "published")
        .or(`title.ilike.${like},country.ilike.${like},summary.ilike.${like}`)
        .limit(4),
      supabase
        .from("industry_groups")
        .select("slug, name, industry")
        .or(`name.ilike.${like},industry.ilike.${like}`)
        .limit(4),
      supabase
        .from("jobs")
        .select("id, title, kind, location")
        .eq("status", "open")
        .or(`title.ilike.${like},description.ilike.${like}`)
        .limit(6),
    ]);

    for (const person of people.data ?? []) {
      hits.push({
        href: `/members/${person.id}`,
        title: person.full_name,
        line: person.headline || person.business_name || "Member",
        where: "Member",
        face: person.avatar_url,
      });
    }
    for (const business of businesses.data ?? []) {
      hits.push({
        href: `/businesses/${business.slug}`,
        title: business.name,
        line: business.tagline ?? business.industry ?? "",
        where: "Business",
      });
    }
    for (const post of posts.data ?? []) {
      hits.push({
        href: `/village/${post.id}`,
        title: post.title,
        line: post.body?.slice(0, 90) ?? "",
        where: post.kind === "offer" ? "Offer" : "Ask",
      });
    }
    for (const market of markets.data ?? []) {
      hits.push({
        href: `/market-exploration/${market.id}`,
        title: market.title,
        line: `${market.country}. ${market.industry}`,
        where: "Market Exploration",
      });
    }
    for (const event of events.data ?? []) {
      hits.push({
        href: `/events/${event.slug}`,
        title: event.title,
        line: whenText(event),
        where: "Event",
      });
    }
    for (const resource of resources.data ?? []) {
      hits.push({
        href: `/library/${resource.id}`,
        title: resource.title,
        line: resource.description ?? "",
        where: "Resource",
      });
    }
    for (const course of courses.data ?? []) {
      hits.push({
        href: `/learning/${course.slug}`,
        title: course.title,
        line: course.summary ?? "",
        where: "Course",
      });
    }
    for (const pathway of pathways.data ?? []) {
      hits.push({
        href: `/markets/${pathway.slug}`,
        title: pathway.title,
        line: `${pathway.country}. ${pathway.summary ?? ""}`,
        where: "Market pathway",
      });
    }
    for (const group of groups.data ?? []) {
      hits.push({
        href: `/groups/${group.slug}`,
        title: group.name,
        line: group.industry,
        where: "Industry Group",
      });
    }
    for (const job of jobs.data ?? []) {
      hits.push({
        href: `/jobs/${job.id}`,
        title: job.title,
        line: job.location ?? "",
        where: job.kind === "job" ? "Hiring" : "Freelance",
      });
    }
  }

  // Results come back in the order they were asked for: people first,
  // then businesses and the rest. Each kind keeps its own mark.
  const groupsOf = Array.from(
    hits.reduce((m, hit) => {
      const key = LOOK[hit.where] ? hit.where : "Other";
      m.set(key, [...(m.get(key) ?? []), hit]);
      return m;
    }, new Map<string, Hit[]>())
  );

  return (
    <WorkspaceShell kind="member" nav="/search">
      <section className={`sx2-hero${term ? " sx2-compact" : ""}`}>
        <div className="sx2-main">
          <p className="sx2-eyebrow">Search</p>
          <h1>Find anyone and anything in the network.</h1>
          <p className="sx2-lead">
            Members, businesses, posts, events, courses and more, across every Village you can see.
          </p>
          <form className="sx2-box" role="search">
            <Ic name="search" />
            <input
              name="q"
              defaultValue={q}
              placeholder="A name, a country, a trade, anything"
              aria-label="Search the network"
              autoFocus
            />
            <button className="btn btn-primary" type="submit">
              Search
            </button>
          </form>
          <div className="sx2-try">
            <span>Try</span>
            {TRY.map((word) => (
              <Link
                key={word}
                href={`/search?q=${encodeURIComponent(word)}`}
                className={term.toLowerCase() === word.toLowerCase() ? "on" : ""}
              >
                {word}
              </Link>
            ))}
          </div>
        </div>
        {term ? null : (
          <div className="sx2-panel" aria-label="In the network now">
            <span className="sx2-panel-h">In the network now</span>
            <div className="sx2-stats">
              {SHELF.map(([href, n, label, icon]) => (
                <Link key={href} href={href} className="sx2-stat">
                  <Ic name={icon} />
                  <b>{n}</b>
                  <small>{label}</small>
                </Link>
              ))}
            </div>
            {freshPeople.length ? (
              <Link className="sx2-faces" href="/directory">
                <span className="sx2-facerow">
                  {freshPeople.map((person) => (
                    <Av key={person.id} name={person.full_name} src={person.avatar_url ?? null} className="av-sm" />
                  ))}
                </span>
                <span>Meet who joined lately</span>
                <Ic name="arrowr" />
              </Link>
            ) : null}
          </div>
        )}
      </section>

      {term.length === 0 && (freshPeople.length || freshEvents.length || freshPosts.length) ? (
        <section className="sec">
          <h2 className="sx-h2">Fresh in the network</h2>
          <div className="sx2-fresh">
            <div className="sx2-col">
              <div className="sx2-colhead">
                <b>New members</b>
                <Link href="/directory">See all</Link>
              </div>
              {freshPeople.length ? (
                freshPeople.map((person) => (
                  <Link className="sx2-item" key={person.id} href={`/members/${person.id}`}>
                    <Av name={person.full_name} src={person.avatar_url ?? null} className="av-sm" />
                    <span>
                      <b>{person.full_name}</b>
                      <small>{person.headline || person.business_name || "Member"}</small>
                    </span>
                  </Link>
                ))
              ) : (
                <p className="sx2-quiet">Nobody new this week.</p>
              )}
            </div>
            <div className="sx2-col">
              <div className="sx2-colhead">
                <b>Coming up</b>
                <Link href="/events">See all</Link>
              </div>
              {freshEvents.length ? (
                freshEvents.map((event) => {
                  const zone = event.timezone || undefined;
                  const d = new Date(event.starts_at);
                  const day = d.toLocaleDateString("en-GB", { day: "numeric", timeZone: zone });
                  const month = d.toLocaleDateString("en-GB", { month: "short", timeZone: zone });
                  return (
                    <Link className="sx2-item" key={event.slug} href={`/events/${event.slug}`}>
                      <span className="sx2-date">
                        <b>{day}</b>
                        <small>{month}</small>
                      </span>
                      <span>
                        <b>{event.title}</b>
                        <small>{whenText(event)}</small>
                      </span>
                    </Link>
                  );
                })
              ) : (
                <p className="sx2-quiet">Nothing on the calendar yet.</p>
              )}
            </div>
            <div className="sx2-col">
              <div className="sx2-colhead">
                <b>Asks and offers</b>
                <Link href="/village">See all</Link>
              </div>
              {freshPosts.length ? (
                freshPosts.map((post) => (
                  <Link className="sx2-item" key={post.id} href={`/village/${post.id}`}>
                    <span className={`sx2-kind sx2-${post.kind}`}>
                      <Ic name={post.kind === "offer" ? "heart" : "hand"} />
                    </span>
                    <span>
                      <b>{post.title}</b>
                      <small>{post.kind === "offer" ? "Offer" : "Ask"}, {ago(post.created_at)}</small>
                    </span>
                  </Link>
                ))
              ) : (
                <p className="sx2-quiet">No open asks or offers.</p>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {term.length === 0 ? (
        <section className="sec">
          <h2 className="sx-h2">Or browse</h2>
          <div className="sx-browse">
            {BROWSE.map(([href, label, line, icon, tone]) => (
              <Link key={href} href={href} className="sx-card">
                <KindMark icon={icon} tone={tone} />
                <span>
                  <b>{label}</b>
                  <small>{line}</small>
                </span>
                <Ic name="arrowr" />
              </Link>
            ))}
          </div>
        </section>
      ) : term.length < 2 ? (
        <section className="sec">
          <p className="sx-note">Type one more letter.</p>
        </section>
      ) : hits.length === 0 ? (
        <section className="sec">
          <div className="sx-none">
            <KindMark icon="search" tone="blue" />
            <h2>Nothing matches &ldquo;{term}&rdquo;</h2>
            <p>Try a shorter word, or ask the Village. Somebody usually knows.</p>
            <Link className="btn btn-primary" href="/village/new?kind=ask">
              <Ic name="plus" />
              Post an ask
            </Link>
          </div>
        </section>
      ) : (
        <section className="sec">
          <p className="sx-count">
            {hits.length} {hits.length === 1 ? "result" : "results"} for &ldquo;{term}&rdquo;
          </p>
          <div className="sx-groups">
            {groupsOf.map(([where, list]) => {
              const look = LOOK[where] ?? LOOK.Other;
              return (
                <div className="sx-group" key={where}>
                  <h2 className="sx-h2">{look.plural}</h2>
                  <div className="sx-list">
                    {list.map((hit, i) => (
                      <Link className="sx-row" key={`${hit.href}-${i}`} href={hit.href}>
                        {where === "Member" ? (
                          <Av name={hit.title} src={hit.face ?? null} className="av-sm" />
                        ) : (
                          <KindMark icon={look.icon} tone={look.tone} />
                        )}
                        <span className="sx-t">
                          <b>{hit.title}</b>
                          {hit.line ? <small>{hit.line}</small> : null}
                        </span>
                        <span className="sx-kind">{where}</span>
                        <Ic name="arrowr" />
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </WorkspaceShell>
  );
}

type Tone = "blue" | "sun" | "pink" | "mint" | "ink";

const TRY = ["Dubai", "Lisbon", "Marketing", "Company setup", "Freelance"];

const BROWSE: [string, string, string, string, Tone][] = [
  ["/directory", "Members", "People in your Village and beyond", "users", "blue"],
  ["/businesses", "Businesses", "What members run, and their offers", "briefcase", "sun"],
  ["/events", "Events", "Gatherings here, elsewhere and online", "cal", "pink"],
  ["/learning", "Learning", "Courses and live workshops", "book", "mint"],
  ["/library", "Resources", "Guides, templates and recordings", "list", "blue"],
  ["/jobs", "Jobs and freelance", "Work offered and wanted", "briefcase", "ink"],
  ["/markets", "Market pathways", "The steps into a new country", "globe", "mint"],
  ["/groups", "Industry Groups", "People in your field", "grid", "sun"],
];

const LOOK: Record<string, { plural: string; icon: string; tone: Tone }> = {
  Member: { plural: "Members", icon: "user", tone: "blue" },
  Business: { plural: "Businesses", icon: "briefcase", tone: "sun" },
  Ask: { plural: "Asks", icon: "hand", tone: "pink" },
  Offer: { plural: "Offers", icon: "heart", tone: "mint" },
  "Market Exploration": { plural: "Market Exploration", icon: "globe", tone: "blue" },
  Event: { plural: "Events", icon: "cal", tone: "pink" },
  Resource: { plural: "Resources", icon: "book", tone: "blue" },
  Course: { plural: "Courses", icon: "play", tone: "mint" },
  "Market pathway": { plural: "Market pathways", icon: "pin", tone: "mint" },
  "Industry Group": { plural: "Industry Groups", icon: "grid", tone: "sun" },
  Hiring: { plural: "Hiring", icon: "briefcase", tone: "ink" },
  Freelance: { plural: "Freelance", icon: "briefcase", tone: "ink" },
  Other: { plural: "More", icon: "search", tone: "blue" },
};

// How long ago something was posted, in plain words.
function ago(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "last week";
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
