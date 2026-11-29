import { DualPage } from "@/components/dual-page";
import { PublicPage } from "@/components/public-page";
import { Arrow, PHOTO } from "@/components/design/parts";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/member";
import { Crumbs } from "@/components/crumbs";
import { Ic } from "@/components/icon";
import { Art, iconOf, verbOf } from "@/components/media-art";
import { videoEmbed } from "@/lib/course";

export default async function MediaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const user = await currentUser();

  const { data: item } = await supabase
    .from("media_items")
    .select("show_slug, *")
    .eq("slug", slug)
    .maybeSingle();

  if (!item) notFound();

  // A visitor gets the designed public page. A member keeps their workspace.
  if (!user) {
    const stamp = {
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: ".1em",
      textTransform: "uppercase" as const,
    };

    return (
      <PublicPage active="/watch">
        <div className="d-page">
          <section style={{ padding: "48px 0 44px" }}>
            <div className="d-wrap">
              <Crumbs trail={[["Watch and Listen", "/watch"]]} />
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, marginTop: 20 }}>
                <span style={{ ...stamp, color: "#4074AE" }}>{item.kind}</span>
                {item.duration ? (
                  <span style={{ ...stamp, color: "#6B7683" }}>{item.duration}</span>
                ) : null}
                {item.member_only ? (
                  <span style={{ ...stamp, color: "#8A5520" }}>Members only</span>
                ) : null}
              </div>
              <h1 className="d-h1" style={{ marginTop: 16, maxWidth: "24ch" }}>{item.title}</h1>
              <p className="d-lead" style={{ marginTop: 18, maxWidth: "52ch", fontSize: 20 }}>
                {item.summary}
              </p>
              {item.external_url ? (
                <p style={{ marginTop: 32 }}>
                  <a
                    className="d-btn d-btn-dark d-shine"
                    href={item.external_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {item.kind === "episode" ? "Listen" : "Watch"} <Arrow />
                  </a>
                </p>
              ) : null}
            </div>
          </section>

          <section>
            <span className="d-thumb" style={{ display: "block", height: "clamp(260px, 46vw, 600px)", borderRadius: 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.cover_url ?? PHOTO.members} alt="" />
            </span>
          </section>

          {item.body ? (
            <section style={{ padding: "72px 0 0" }}>
              <div className="d-wrap">
                <p
                  className="d-body"
                  style={{ whiteSpace: "pre-wrap", maxWidth: "68ch", fontSize: 18, lineHeight: 1.75 }}
                >
                  {item.body}
                </p>
              </div>
            </section>
          ) : null}

          <section style={{ padding: "96px 0 104px" }}>
            <div className="d-wrap">
              <div className="d-dark" style={{ borderRadius: 6, padding: 52 }}>
                <h2 className="d-h2" style={{ maxWidth: "20ch" }}>This is what the network sounds like</h2>
                <p className="d-lead" style={{ marginTop: 14, maxWidth: "46ch" }}>
                  Most of what happens here is between members, in their own
                  cities.
                </p>
                <div style={{ marginTop: 30 }}>
                  <Link className="d-btn d-btn-mint d-shine" href="/apply">
                    Request an invitation <Arrow />
                  </Link>
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 32 }}>
                <Link className="d-btn d-btn-line d-shine" href={`/watch/share?item=${slug}`}>
                  Share this
                </Link>
                {item.show_slug ? (
                  <Link className="d-btn d-btn-line d-shine" href={`/watch/show/${item.show_slug}`}>
                    The whole show
                  </Link>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </PublicPage>
    );
  }

  // The member view. A link a player can be made from plays right here;
  // any other link opens where it lives; without one, the cover says the
  // recording is on its way.
  const embed = videoEmbed(item.external_url);
  const [{ count: sameCover }, { data: moreRows }, { data: show }] = await Promise.all([
    item.cover_url
      ? supabase
          .from("media_items")
          .select("id", { count: "exact", head: true })
          .eq("cover_url", item.cover_url)
      : Promise.resolve({ count: 0 }),
    supabase
      .from("media_items")
      .select("id, slug, kind, title, summary, duration, cover_url, show_slug, member_only")
      .not("published_at", "is", null)
      .neq("id", item.id)
      .order("published_at", { ascending: false })
      .limit(24),
    item.show_slug
      ? supabase.from("shows").select("slug, name").eq("slug", item.show_slug).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  // A cover shared with other pieces is a placeholder, as on the list.
  const cover = item.cover_url && (sameCover ?? 0) <= 1 ? item.cover_url : null;
  const pool = moreRows ?? [];
  const more = [
    ...pool.filter((m) => item.show_slug && m.show_slug === item.show_slug),
    ...pool.filter((m) => !(item.show_slug && m.show_slug === item.show_slug) && m.kind === item.kind),
    ...pool.filter((m) => m.kind !== item.kind && !(item.show_slug && m.show_slug === item.show_slug)),
  ].slice(0, 3);
  const used = new Map<string, number>();
  for (const m of pool) if (m.cover_url) used.set(m.cover_url, (used.get(m.cover_url) ?? 0) + 1);
  const kindWord = item.kind === "video" ? "Video" : item.kind === "episode" ? "Podcast" : "Article";
  const service = (() => {
    try {
      const host = new URL(item.external_url ?? "").hostname.replace(/^www\./, "");
      if (/spotify/.test(host)) return "Spotify";
      if (/apple/.test(host)) return "Apple Podcasts";
      if (/youtu/.test(host)) return "YouTube";
      if (/vimeo/.test(host)) return "Vimeo";
      if (/soundcloud/.test(host)) return "SoundCloud";
      return null;
    } catch {
      return null;
    }
  })();

  return (
    <DualPage member={Boolean(user)} nav="/watch" active="/watch">
      <section className="sec wv">
        <Crumbs trail={[["Watch and Listen", "/watch"]]} />

        <div className="wv-stage">
          {embed ? (
            <iframe
              src={embed.src}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : item.external_url ? (
            <a className="wv-cover" href={item.external_url} target="_blank" rel="noreferrer">
              <Art item={{ kind: item.kind, cover_url: cover, duration: item.duration }} big />
              <span className="wv-open">
                {verbOf(item.kind)}
                {service ? ` on ${service}` : ""}
                <Ic name="external" />
              </span>
            </a>
          ) : (
            <div className="wv-cover">
              <Art item={{ kind: item.kind, cover_url: cover, duration: item.duration }} big />
              <span className="wv-soon">The recording is not up yet</span>
            </div>
          )}
        </div>

        <div className="wv-head">
          <div className="wv-text">
            <span className="wl-kind">
              {kindWord}
              {item.duration ? `, ${item.duration}` : ""}
              {item.episode_number ? `, episode ${item.episode_number}` : ""}
              {item.member_only ? <i>Members only</i> : null}
            </span>
            <h1>{item.title}</h1>
            {item.summary ? <p className="wv-sum">{item.summary}</p> : null}
            {show ? (
              <Link className="wv-show" href={`/watch/show/${show.slug}`}>
                <Ic name="mic" />
                From {show.name}
                <Ic name="arrowr" />
              </Link>
            ) : null}
          </div>
          <div className="wv-actions">
            {item.external_url && !embed ? (
              <a className="btn btn-primary" href={item.external_url} target="_blank" rel="noreferrer">
                <Ic name={iconOf(item.kind)} />
                {verbOf(item.kind)}
              </a>
            ) : null}
            <Link className="btn btn-ghost" href={`/watch/share?item=${slug}`}>
              <Ic name="share" />
              Share this
            </Link>
          </div>
        </div>

        {item.body ? <div className="wv-body">{item.body}</div> : null}
      </section>

      {more.length ? (
        <section className="sec">
          <div className="sechead">
            <h2 style={{ fontSize: 20 }}>More to watch and listen</h2>
            <Link className="small" href="/watch">
              Everything
            </Link>
          </div>
          <div className="wl-grid">
            {more.map((m) => (
              <Link className="wl-card" key={m.id} href={`/watch/${m.slug}`}>
                <Art
                  item={{
                    kind: m.kind,
                    cover_url: m.cover_url && (used.get(m.cover_url) ?? 0) <= 1 && m.cover_url !== item.cover_url ? m.cover_url : null,
                    duration: m.duration,
                  }}
                />
                <span className="wl-body">
                  <span className="wl-kind">
                    {m.kind === "video" ? "Video" : m.kind === "episode" ? "Podcast" : "Article"}
                    {m.member_only ? <i>Members only</i> : null}
                  </span>
                  <b>{m.title}</b>
                  {m.summary ? <span className="wl-sum">{m.summary}</span> : null}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </DualPage>
  );
}
