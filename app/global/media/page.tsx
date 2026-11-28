import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireGlobal } from "@/lib/access";
import { timeAgo } from "@/lib/member";
import { ArticleForm, SuggestionDecision } from "./forms";
import { Crumbs } from "@/components/crumbs";
import { Empty } from "@/components/empty";
import { Ic } from "@/components/icon";
import { KindMark } from "@/components/tile";
import { say, publishLabel } from "@/lib/labels";

export const metadata = { title: "Media, the Global team" };

export default async function GlobalMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; done?: string; show?: string }>;
}) {
  const { edit, done, show = "" } = await searchParams;
  await requireGlobal();
  const supabase = await createClient();

  const [{ data: articles }, { data: villages }, { data: suggestions }] =
    await Promise.all([
      supabase
        .from("articles")
        .select("id, slug, kind, title, standfirst, body, cover_url, about_id, village_id, member_only, status, published_at, updated_at")
        .order("updated_at", { ascending: false })
        .limit(60),
      supabase.from("villages").select("id, name").order("name"),
      supabase
        .from("story_suggestions")
        .select("id, profile_id, about, body, status, created_at")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

  const suggesterIds = [...new Set((suggestions ?? []).map((s) => s.profile_id))];
  const { data: suggesters } = suggesterIds.length
    ? await supabase
        .from("member_records")
        .select("id, full_name")
        .in("id", suggesterIds)
    : { data: [] };

  const editing = (articles ?? []).find((a) => a.id === edit);

  const waiting = (suggestions ?? []).filter((x) => x.status === "new").length;

  if (editing || edit === "new") {
    return (
      <main className="wrap">
        <section className="sec">
          <Crumbs trail={[["Media", "/global/media"], [editing ? editing.title : "A new piece"]]} />
          <h1>{editing ? "Edit the piece" : "A new piece"}</h1>
          <p className="lead">{editing ? `Last changed ${timeAgo(editing.updated_at)}.` : "A member story or a guide."}</p>
        </section>
        <div style={{ maxWidth: 760 }}>
          <ArticleForm villages={villages ?? []} article={editing} />
        </div>
      </main>
    );
  }

  return (
    <main className="wrap">
      <section className="sec">
        <Crumbs trail={[["The Global team", "/global"], ["Media"]]} />
        <h1>Media</h1>
        <p className="lead">Stories and guides.</p>
        <p>
          <Link className="btn btn-primary" href="/global/media?edit=new">
            <Ic name="plus" />
            New piece
          </Link>
        </p>
      </section>
      {done ? <div className="flag ok" style={{ marginBottom: 16 }}>Saved.</div> : null}

      <nav className="tabs set-tabs" style={{ marginBottom: 20 }}>
        <Link href="/global/media" aria-current={show === "suggested" ? undefined : "page"}>
          Everything written
        </Link>
        <Link href="/global/media?show=suggested" aria-current={show === "suggested" ? "page" : undefined}>
          Suggested by members
          {waiting ? <span className="count" style={{ marginLeft: 6 }}>{waiting}</span> : null}
        </Link>
      </nav>

      {show === "suggested" ? (
        (suggestions ?? []).length === 0 ? (
          <Empty line="Nothing suggested yet." />
        ) : (
          <div className="stack">
            {(suggestions ?? []).map((suggestion) => (
              <div className="panel" key={suggestion.id}>
                <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                  <b>
                    {suggesters?.find((x) => x.id === suggestion.profile_id)?.full_name ?? "A member"}
                    <span className="muted" style={{ fontWeight: 400 }}>, about {suggestion.about}</span>
                  </b>
                  <span className={`ed-status ${suggestion.status === "new" ? "re-wait" : "off"}`}>
                    {suggestion.status === "new" ? "New" : suggestion.status}
                    {" · "}
                    {timeAgo(suggestion.created_at)}
                  </span>
                </div>
                <p style={{ whiteSpace: "pre-wrap", margin: "10px 0 12px" }}>{suggestion.body}</p>
                <SuggestionDecision id={suggestion.id} />
              </div>
            ))}
          </div>
        )
      ) : (articles ?? []).length === 0 ? (
        <Empty line="Nothing written yet." />
      ) : (
        <div className="ed-list">
          {(articles ?? []).map((article) => (
            <Link className="ed ed-link" href={`/global/media?edit=${article.id}`} key={article.id}>
              <span className="ed-sum">
                {article.cover_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img className="tile-mark" src={article.cover_url} alt="" />
                ) : (
                  <KindMark icon={article.kind === "guide" ? "book" : "user"} tone={article.kind === "guide" ? "blue" : "mint"} />
                )}
                <span className="ed-t">
                  <b>{article.title}</b>
                  <small>
                    {article.kind === "guide" ? "Guide" : "Member story"}
                    {article.standfirst ? ` · ${article.standfirst}` : ""}
                  </small>
                </span>
                <span className={`ed-status ${article.status === "published" ? "on" : "off"}`}>
                  {say(publishLabel, article.status)}
                </span>
                <span className="ed-edit">
                  Edit
                  <Ic name="arrowr" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}