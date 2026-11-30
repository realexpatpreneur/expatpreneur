import { notFound } from "next/navigation";
import { requireGlobal } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import { isDoc, emptyDoc, type PbDoc } from "@/lib/pb/types";
import { pbData } from "@/lib/pb/data";
import { startingDoc } from "@/lib/pb/existing";
import { PAGE_COLUMNS, type PageRow } from "@/lib/pb/pages";
import { Editor } from "@/components/pb/editor";
import "../../pb-editor.css";

export const metadata = { title: "Page builder, ExpatPreneurs Global" };

const MENUS: [string, string][] = [
  ["header", "The header menu"],
  ["footer_explore", "Footer, Explore"],
  ["footer_villages", "Footer, Villages"],
  ["footer_marketplace", "Footer, Marketplace"],
  ["footer_stories", "Footer, Stories"],
  ["footer_company", "Footer, Company"],
  ["legal", "Footer, the small print"],
];

// The builder: the whole screen, outside the Global workspace, the way
// a page builder is used.
export default async function BuilderPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireGlobal();
  const { slug } = await params;
  const supabase = await createClient();

  const [{ data: row }, { data: draft }, { data: villages }, { data: pages }] = await Promise.all([
    supabase.from("pages").select(PAGE_COLUMNS).eq("slug", slug).maybeSingle(),
    supabase.from("page_drafts").select("doc, updated_at").eq("slug", slug).maybeSingle(),
    supabase.from("villages").select("slug, name").order("name"),
    supabase.from("pages").select("title, path").eq("kind", "page").order("title"),
  ]);
  if (!row) notFound();
  const page = row as PageRow;

  // What goes on the canvas: the draft being worked on, or what is live,
  // or the site's own page rebuilt in widgets, or nothing.
  const initial: PbDoc =
    (draft && isDoc(draft.doc) ? draft.doc : null) ??
    (isDoc(page.doc) && page.doc.nodes.length ? page.doc : null) ??
    startingDoc(slug) ??
    emptyDoc();

  const data = await pbData(initial.nodes, {});

  const links: [string, string][] = [
    ...((pages ?? []) as { title: string; path: string }[]).map((p) => [p.path, p.title] as [string, string]),
    ["/apply", "Request your invitation"],
    ["/apply/status", "Your invitation request"],
    ["/login", "Log in"],
    ["/villages/suggest", "Suggest a city"],
    ["/contact?kind=partnership", "Partnerships"],
    ["/contact?kind=press", "Press"],
    ...((villages ?? []) as { slug: string; name: string }[]).map((v) => [`/villages/${v.slug}`, `${v.name} Village`] as [string, string]),
  ];

  return (
    <Editor
      slug={page.slug}
      kind={page.kind ?? "page"}
      builtin={Boolean(page.builtin)}
      status={page.status}
      publishAt={page.publish_at}
      liveDoc={isDoc(page.doc) ? page.doc : null}
      initial={initial}
      initialData={data}
      savedAt={draft?.updated_at ?? null}
      info={{
        title: page.title,
        path: page.path,
        search_title: page.search_title ?? "",
        search_description: page.search_description ?? "",
        share_image: page.share_image ?? "",
        noindex: Boolean(page.noindex),
      }}
      ctx={{ menus: MENUS, villages: (villages ?? []) as { slug: string; name: string }[], links }}
    />
  );
}
