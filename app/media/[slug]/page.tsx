import { DualPage } from "@/components/dual-page";
import { Av } from "@/components/bits";
import { PublicPage } from "@/components/public-page";
import { Arrow } from "@/components/design/parts";
import Link from "next/link";
import { profileOf } from "@/lib/names";
import { notFound, permanentRedirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { whoIsHere } from "@/lib/member";
import { ArticleBody } from "@/components/article-body";

const kindLabel: Record<string, string> = {
  story: "Member story",
  guide: "Guide",
  note: "Note",
};

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const me = await whoIsHere();

  // A members-only piece simply does not come back for a stranger, so
  // there is nothing here to get wrong.
  const { data: article } = await supabase
    .from("articles")
    .select("id, slug, kind, title, standfirst, body, cover_url, about_id, village_id, member_only, published_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!article && /^[a-z0-9-]{60,}$/.test(slug)) {
    // Early pieces were saved with their address cut at 60 characters,
    // and some have since been given the whole title. Either form of the
    // address still finds the piece, and lands on the one it has now.
    const { data: other } = await supabase
      .from("articles")
      .select("slug")
      .eq("status", "published")
      .or(
        slug.length > 60
          ? `slug.eq.${slug.slice(0, 60)}`
          : `slug.like.${slug}%`
      )
      .limit(1)
      .maybeSingle();
    if (other?.slug && other.slug !== slug) {
      permanentRedirect(`/media/${other.slug}`);
    }
  }
  if (!article) notFound();

  const [{ data: about }, { data: village }] = await Promise.all([
    article.about_id
      ? supabase
          .from("profiles")
          .select("id, full_name, headline, public_profile, avatar_url")
          .eq("id", article.about_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    article.village_id
      ? supabase
          .from("villages")
          .select("name")
          .eq("id", article.village_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  // A visitor gets the designed public page. A member keeps their workspace.
  if (!me) {
    const stamp = {
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: ".1em",
      textTransform: "uppercase" as const,
    };

    return (
      <PublicPage active="/media">
        <div className="d-page">
          <section style={{ padding: "56px 0 44px" }}>
            <div className="d-wrap">
              <Link className="d-ulink" href="/media" style={{ fontSize: 14 }}>
                Media
              </Link>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, marginTop: 36 }}>
                <span style={{ ...stamp, color: "#4074AE" }}>
                  {kindLabel[article.kind] ?? article.kind}
                </span>
                {village?.name ? (
                  <span style={{ ...stamp, color: "#6B7683" }}>{village.name}</span>
                ) : null}
                {article.member_only ? (
                  <span style={{ ...stamp, color: "#8A5520" }}>Members only</span>
                ) : null}
              </div>
              <h1 className="d-h1" style={{ marginTop: 16, maxWidth: "24ch" }}>
                {article.title}
              </h1>
              {article.standfirst ? (
                <p className="d-lead" style={{ marginTop: 18, maxWidth: "52ch", fontSize: 20 }}>
                  {article.standfirst}
                </p>
              ) : null}
            </div>
          </section>

          {article.cover_url ? (
            <section style={{ paddingBottom: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.cover_url}
                alt=""
                style={{ width: "100%", height: "clamp(280px, 46vw, 620px)", objectFit: "cover" }}
              />
            </section>
          ) : null}

          <section style={{ padding: "72px 0 104px" }}>
            <div className="d-wrap d-media" style={{ gap: 64 }}>
              <div
                className="d-body"
                style={{ maxWidth: "68ch", fontSize: 18, lineHeight: 1.75 }}
              >
                <ArticleBody text={article.body ?? ""} />
              </div>

              <div>
                {about ? (
                  <div className="d-card-paper" style={{ padding: 28 }}>
                    <h3 style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-.02em" }}>The member</h3>
                    <p className="d-body" style={{ marginTop: 10 }}>
                      <b style={{ color: "#0F1419" }}>{about.full_name}</b>
                      {about.headline ? `. ${about.headline}` : ""}
                    </p>
                    {about.public_profile || me ? (
                      <Link
                        className="d-btn d-btn-sm d-btn-line d-shine"
                        href={`/members/${about.id}`}
                        style={{ marginTop: 20 }}
                      >
                        {profileOf(about.full_name)}
                      </Link>
                    ) : null}
                  </div>
                ) : null}

                <div className="d-inkbox" style={{ padding: 32, marginTop: about ? 24 : 0 }}>
                  <h3 className="d-h2 d-light" style={{ fontSize: 24 }}>Join them</h3>
                  <p style={{ marginTop: 10, fontSize: 15, lineHeight: 1.6, color: "#B9C3CD" }}>
                    Membership is by invitation.
                  </p>
                  <div style={{ marginTop: 24 }}>
                    <Link className="d-btn d-btn-mint d-shine" href="/apply">
                      Request an invitation <Arrow />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </PublicPage>
    );
  }

  return (
    <DualPage member={Boolean(me)} nav="/media" active="/media">
      <article className="ar">
        <header className="ar-head">
          <Link className="ar-back" href="/media">
            Stories
          </Link>
          <p className="ar-kind">
            {kindLabel[article.kind] ?? article.kind}
            {village?.name ? <span>{village.name} Village</span> : null}
            {article.member_only ? <i>Members only</i> : null}
          </p>
          <h1>{article.title}</h1>
          {article.standfirst ? <p className="ar-stand">{article.standfirst}</p> : null}
          <div className="ar-by">
            {about ? (
              <>
                <Av name={about.full_name} src={about.avatar_url ?? null} className="av-sm" />
                <span>
                  <b>{about.full_name}</b>
                  {about.headline ? <small>{about.headline}</small> : null}
                </span>
              </>
            ) : null}
            {article.published_at ? (
              <time dateTime={article.published_at}>
                {new Date(article.published_at).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </time>
            ) : null}
          </div>
        </header>

        {article.cover_url ? (
          <figure className="ar-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={article.cover_url} alt="" />
          </figure>
        ) : null}

        <div className="ar-body article-body">
          <ArticleBody text={article.body ?? ""} headingStyle={{}} />
        </div>

        <footer className="ar-foot">
          {about ? (
            <div className="ar-card">
              <Av name={about.full_name} src={about.avatar_url ?? null} className="av-md" />
              <span>
                <small>The member in this story</small>
                <b>{about.full_name}</b>
                {about.headline ? <em>{about.headline}</em> : null}
              </span>
              {about.public_profile || me ? (
                <Link className="btn btn-ghost" href={`/members/${about.id}`}>
                  {profileOf(about.full_name)}
                </Link>
              ) : null}
            </div>
          ) : null}
          {me ? (
            <div className="ar-card ar-wash">
              <span>
                <small>There is a story here</small>
                <b>If you know one worth telling, say so.</b>
              </span>
              <Link className="btn btn-ghost" href="/media/suggest">
                Suggest a story
              </Link>
            </div>
          ) : (
            <div className="ar-card ar-wash">
              <span>
                <small>Join them</small>
                <b>Membership is by invitation.</b>
              </span>
              <Link className="btn btn-primary" href="/apply">
                Request an invitation
              </Link>
            </div>
          )}
        </footer>
      </article>
      </DualPage>
  );
}
