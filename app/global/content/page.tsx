import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireGlobal } from "@/lib/access";
import { timeAgo } from "@/lib/member";
import { Crumbs } from "@/components/crumbs";
import { Ic } from "@/components/icon";
import { PAGES } from "@/lib/pb/templates";
import { NewPage } from "./new-page";

export const metadata = { title: "Pages, the Global team" };

type Row = {
  slug: string;
  title: string;
  path: string;
  kind: string;
  status: string;
  builtin: boolean;
  doc: unknown;
  publish_at: string | null;
  updated_at: string;
};

function state(p: Row) {
  if (p.publish_at && new Date(p.publish_at).getTime() > Date.now()) return { cls: "sched", text: "Scheduled" };
  if (p.status === "live" && p.doc) return { cls: "live", text: "Built and live" };
  if (p.status === "live") return { cls: "live", text: "Live, old editor" };
  return p.builtin ? { cls: "code", text: p.kind === "page" ? "Showing the coded version" : "Showing the coded one" } : { cls: "draft", text: "Draft" };
}

// Every page of the public site, the header and the footer, each opening
// in the page builder.
export default async function PagesListPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireGlobal();
  const { deleted } = await searchParams;
  const supabase = await createClient();

  const [{ data: rows }, { data: drafts }, { data: saved }] = await Promise.all([
    supabase.from("pages").select("slug, title, path, kind, status, builtin, doc, publish_at, updated_at").order("title"),
    supabase.from("page_drafts").select("slug, updated_at"),
    supabase.from("page_templates").select("id, name").eq("kind", "page").order("name"),
  ]);
  const all = (rows ?? []) as Row[];
  const parts = all.filter((p) => p.kind !== "page");
  const pages = all.filter((p) => p.kind === "page");
  const draftAt = (slug: string) => (drafts ?? []).find((d) => d.slug === slug)?.updated_at ?? null;

  const card = (p: Row) => {
    const s = state(p);
    const worked = draftAt(p.slug);
    return (
      <div className="pg-row" key={p.slug}>
        <span className="pg-ic">
          <Ic name={p.kind === "header" ? "menu" : p.kind === "footer" ? "list" : p.path === "/" ? "home" : "grid"} />
        </span>
        <div className="pg-t">
          <b>{p.title}</b>
          <small>
            {p.kind === "page" ? p.path : p.kind === "header" ? "Across the top of every public page" : "Along the bottom of every public page"}
            {worked ? `. Worked on ${timeAgo(worked)}` : ""}
          </small>
        </div>
        <span className={`pg-chip ${s.cls}`}>{s.text}</span>
        <div className="pg-acts">
          {p.kind === "page" && (p.status === "live" || p.builtin) ? (
            <a className="btn btn-ghost btn-sm" href={p.path} target="_blank" rel="noreferrer">
              View
            </a>
          ) : null}
          <Link className="btn btn-primary btn-sm" href={`/builder/${p.slug}`}>
            Edit in the builder
          </Link>
        </div>
      </div>
    );
  };

  return (
    <main className="wrap">
      <section className="sec">
        <Crumbs trail={[["The Global team", "/global"], ["Pages"]]} />
        <h1>Pages</h1>
        <p className="lead">The public website, built in the page builder: sections, columns and widgets on a canvas, for computers, tablets and phones.</p>
      </section>
      {deleted ? <div className="flag ok" style={{ marginBottom: 16 }}>The page was deleted.</div> : null}

      <div className="pg-grid">
        <div className="pg-main">
          <section className="pg-card">
            <h2>Header and footer</h2>
            <div className="pg-rows">{parts.map(card)}</div>
          </section>
          <section className="pg-card">
            <h2>Pages</h2>
            <div className="pg-rows">{pages.map(card)}</div>
          </section>
        </div>
        <aside className="pg-side">
          <section className="pg-card">
            <h2>A new page</h2>
            <NewPage
              starters={PAGES.map((t) => [`starter:${t.key}`, t.name])}
              saved={(saved ?? []).map((t) => [`template:${t.id}`, t.name])}
              copies={pages.map((p) => [`copy:${p.slug}`, p.title])}
            />
          </section>
          <section className="pg-card pg-how">
            <h2>How it works</h2>
            <p>Nothing changes on the site until you press Publish in the builder. Until a page from the code is published from the builder, the site keeps showing the coded version.</p>
            <p>Every save and publish is kept under History in the builder, so any earlier version can be brought back.</p>
            <p>To put a new page in the menus, add it under <Link href="/global/menus">Menus</Link>.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
