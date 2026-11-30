import { notFound } from "next/navigation";
import { requireGlobal } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import { isDoc, type PbDoc } from "@/lib/pb/types";
import { startingDoc } from "@/lib/pb/existing";
import { PublicPage } from "@/components/public-page";
import { BuiltDoc } from "@/components/pb/built";

export const metadata = { title: "Preview, ExpatPreneurs Global", robots: { index: false } };

// The draft as the public would see it, with the site around it. Only the
// Global team can open it.
export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireGlobal();
  const { slug } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const [{ data: row }, { data: draft }] = await Promise.all([
    supabase.from("pages").select("slug, kind, doc").eq("slug", slug).maybeSingle(),
    supabase.from("page_drafts").select("doc").eq("slug", slug).maybeSingle(),
  ]);
  if (!row) notFound();
  const doc: PbDoc | null = (draft && isDoc(draft.doc) ? draft.doc : null) ?? (isDoc(row.doc) ? row.doc : null) ?? startingDoc(slug);
  if (!doc) notFound();

  return (
    <PublicPage>
      <div className="pb-preview-flag">Preview of the draft. Nothing here is on the site until it is published.</div>
      <BuiltDoc doc={doc} query={query} />
    </PublicPage>
  );
}
