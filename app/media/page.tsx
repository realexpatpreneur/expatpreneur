import type { Metadata } from "next";
import { pageMeta } from "@/lib/pb/pages";
import { DualPage } from "@/components/dual-page";
import { Ic } from "@/components/icon";
import { myRoles } from "@/lib/roles";
import { PublicPage } from "@/components/public-page";
import { PageBlocks } from "@/components/page-blocks";
import { Arrow, Faces, PHOTO } from "@/components/design/parts";
import Link from "next/link";
import { Empty } from "@/components/empty";
import { createClient } from "@/lib/supabase/server";
import { whoIsHere } from "@/lib/member";
import { SubscribeForm } from "./subscribe-form";

const META: Metadata = {
  title: "Media, ExpatPreneurs Global",
  description:
    "Stories about members building a business away from home, and what they learned doing it.",
};

// What the code says, unless the page has been published from the page
// builder with its own search details.
export async function generateMetadata(): Promise<Metadata> {
  return pageMeta("media", META);
}

// Photographs for pieces that have no cover of their own yet.
const COVERS = [PHOTO.table, PHOTO.ines, PHOTO.members, PHOTO.julien, PHOTO.kristiane, PHOTO.reader];

const kindLabel: Record<string, string> = {
  story: "Member story",
  guide: "Guide",
  note: "Note",
};

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind = "" } = await searchParams;
  const supabase = await createClient();
  const me = await whoIsHere();

  let query = supabase
    .from("articles")
    .select("id, slug, kind, title, standfirst, cover_url, member_only, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(40);

  if (kind) query = query.eq("kind", kind);

  const { data: articles } = await query;

  // A visitor gets the designed public page. A member keeps their workspace.
  if (!me) {
    const list = articles ?? [];
    const lead = list[0] ?? null;
    const rest = list.filter((a) => a !== lead);
    const cover = (a: { cover_url: string | null }, i: number) =>
      a.cover_url ?? COVERS[i % COVERS.length];

    return (
      <PublicPage active="/media">
        <PageBlocks data={{ articles: articles ?? [] }} slug="media">
          <div className="d-page">
            <section style={{ padding: "64px 0 44px" }}>
              <div className="d-wrap">
                <h1 className="d-h1">Media</h1>
                <p className="d-lead" style={{ marginTop: 18, maxWidth: "46ch" }}>
                  Stories about members building a business away from home, and what
                  they learned doing it.
                </p>
              </div>
            </section>

            <div className="d-wrap">
              <nav className="d-tabs" aria-label="Kind">
                <Link className={kind ? "" : "on"} href="/media">
                  Everything
                </Link>
                <Link className={kind === "story" ? "on" : ""} href="/media?kind=story">
                  Member stories
                </Link>
                <Link className={kind === "guide" ? "on" : ""} href="/media?kind=guide">
                  Guides
                </Link>
                <Link className={kind === "note" ? "on" : ""} href="/media?kind=note">
                  Notes
                </Link>
              </nav>
            </div>

            <section style={{ padding: "56px 0 96px" }}>
              <div className="d-wrap">
                {list.length === 0 ? (
                  <p className="d-body">Nothing published here yet.</p>
                ) : (
                  <>
                    {lead ? (
                      <Link className="d-feature" href={`/media/${lead.slug}`}>
                        <span className="d-fimg">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={cover(lead, 0)} alt="" />
                        </span>
                        <span style={{ display: "flex", flexDirection: "column", padding: 36 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "#6B7683" }}>
                            {kindLabel[lead.kind] ?? lead.kind}
                          </span>
                          <span className="d-body" style={{ display: "block", marginTop: 20, fontSize: 17, lineHeight: 1.55 }}>
                            <b style={{ fontSize: 25, fontWeight: 800, letterSpacing: "-.025em", color: "#0F1419" }}>{lead.title}</b>
                            {lead.standfirst ? `. ${lead.standfirst}` : ""}
                          </span>
                          {lead.member_only ? (
                            <span className="d-small" style={{ display: "block", marginTop: "auto", paddingTop: 24, fontSize: 13 }}>
                              Members only
                            </span>
                          ) : null}
                        </span>
                      </Link>
                    ) : null}

                    <div style={{ marginTop: lead && rest.length ? 56 : 0 }}>
                      {rest.map((article, i) => (
                        <Link className="d-mrow" href={`/media/${article.slug}`} key={article.id}>
                          <span className="d-thumb" style={{ height: 86 }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={cover(article, i + 1)} alt="" />
                          </span>
                          <span>
                            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "#6B7683" }}>
                              {kindLabel[article.kind] ?? article.kind}
                            </span>
                            <span className="d-body" style={{ display: "block", marginTop: 4, fontSize: 15 }}>
                              <b style={{ color: "#0F1419" }}>{article.title}</b>
                              {article.standfirst ? `. ${article.standfirst}` : ""}
                            </span>
                            {article.member_only ? (
                              <span className="d-small" style={{ display: "block", marginTop: 6, fontSize: 13 }}>
                                Members only
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>

            <section className="d-sec d-washed">
              <div className="d-wrap">
                <div className="d-boxed d-form" style={{ maxWidth: 640, background: "#FFFFFF" }}>
                  <h2 className="d-h2" style={{ fontSize: 28 }}>The newsletter</h2>
                  <p className="d-body" style={{ marginTop: 12, fontSize: 16, maxWidth: "52ch" }}>
                    Member stories and what is opening where, once a month. Members
                    can switch it off in their settings, and anybody can
                    unsubscribe from the email itself.
                  </p>
                  <div style={{ marginTop: 24 }}>
                    <SubscribeForm source="media" />
                  </div>
                </div>
              </div>
            </section>

            <section className="d-sec">
              <div className="d-wrap">
                <div className="d-dark" style={{ borderRadius: 6, padding: 52, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 32 }}>
                  <div style={{ flex: "1 1 440px", minWidth: 0 }}>
                    <span style={{ display: "block", marginBottom: 22 }}>
                      <Faces srcs={[PHOTO.ines, PHOTO.tomas, PHOTO.julien]} size={48} />
                    </span>
                    <h2 className="d-h2">The people in these stories are members</h2>
                    <p className="d-lead" style={{ marginTop: 12 }}>
                      Membership is by invitation.
                    </p>
                  </div>
                  <Link className="d-btn d-btn-mint d-shine" href="/apply">
                    Request an invitation <Arrow />
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </PageBlocks>
      </PublicPage>
    );
  }

  return (
    <DualPage member={Boolean(me)} nav="/media" active="/media">
      <PageBlocks builder={false} data={{ articles: articles ?? [] }} slug="media">
        <section className={me ? "sec" : "pubsec hero-center"}>
          <h1>Media</h1>
          <p className="lead">Stories of members building away from home.</p>
          {me && (await myRoles()).globalAdmin ? (
            <p>
              <Link className="btn btn-primary" href="/global/media?edit=new">
                <Ic name="plus" />
                New piece
              </Link>
            </p>
          ) : null}
          <div className="tabs">
            <Link className={`chip ${kind ? "" : "chip-mint"}`} href="/media">
              Everything
            </Link>
            <Link
              className={`chip ${kind === "story" ? "chip-mint" : ""}`}
              href="/media?kind=story"
            >
              Member stories
            </Link>
            <Link
              className={`chip ${kind === "guide" ? "chip-mint" : ""}`}
              href="/media?kind=guide"
            >
              Guides
            </Link>
            <Link
              className={`chip ${kind === "note" ? "chip-mint" : ""}`}
              href="/media?kind=note"
            >
              Notes
            </Link>
          </div>
        </section>

        <section className="sec">
          {(articles ?? []).length === 0 ? (
            <Empty line="Nothing published here yet." />
          ) : (
            <>
              {(() => {
                const lead = (articles ?? [])[0];
                return (
                  <Link className="st-lead" href={`/media/${lead.slug}`}>
                    <span className={`st-pic${lead.cover_url ? "" : " st-drawn"}`}>
                      {lead.cover_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={lead.cover_url} alt="" />
                      ) : (
                        <Ic name="book" />
                      )}
                    </span>
                    <span className="st-text">
                      <span className="st-kind">
                        {kindLabel[lead.kind] ?? lead.kind}
                        {lead.member_only ? <i>Members only</i> : null}
                      </span>
                      <b>{lead.title}</b>
                      {lead.standfirst ? <span className="st-stand">{lead.standfirst}</span> : null}
                      <span className="st-read">
                        Read the story
                        <Ic name="arrowr" />
                      </span>
                    </span>
                  </Link>
                );
              })()}
              {(articles ?? []).length > 1 ? (
                <div className="st-grid">
                  {(articles ?? []).slice(1).map((article) => (
                    <Link className="st-card" href={`/media/${article.slug}`} key={article.id}>
                      <span className={`st-pic${article.cover_url ? "" : " st-drawn"}`}>
                        {article.cover_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={article.cover_url} alt="" />
                        ) : (
                          <Ic name="book" />
                        )}
                      </span>
                      <span className="st-kind">
                        {kindLabel[article.kind] ?? article.kind}
                        {article.member_only ? <i>Members only</i> : null}
                      </span>
                      <b>{article.title}</b>
                      {article.standfirst ? <span className="st-stand">{article.standfirst}</span> : null}
                    </Link>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </section>

        <section className="sec">
          <div className="st-asides">
            <div className="st-aside">
              <h3>The newsletter</h3>
              <p>Member stories, once a month.</p>
              <SubscribeForm source="media" />
            </div>
            {me ? (
              <div className="st-aside st-aside-wash">
                <h3>There is a story here</h3>
                <p>Something you or another member did? Tell the team.</p>
                <Link className="btn btn-ghost" href="/media/suggest">
                  Suggest a story
                </Link>
              </div>
            ) : (
              <div className="st-aside st-aside-wash">
                <h3>The people in these stories are members</h3>
                <p>Membership is by invitation.</p>
                <Link className="btn btn-primary" href="/apply">
                  Request an invitation
                </Link>
              </div>
            )}
          </div>
        </section>
            </PageBlocks>
</DualPage>
  );
}
