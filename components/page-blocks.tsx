import { livePage } from "@/lib/pages";
import { Blocks, type BlockData } from "@/components/blocks";
import { builtPage } from "@/lib/pb/pages";
import { BuiltDoc } from "@/components/pb/built";

// A page published from the page builder shows what was built. Before
// that, a page published from the old block editor shows its blocks, and
// otherwise the version in the code shows, which is what sits inside
// this component. Unpublishing brings the code back.
//
// Pages that give members a workspace of their own pass builder={false}
// on that version, so only the public version is replaced.
export async function PageBlocks({
  slug,
  data,
  query,
  builder = true,
  children,
}: {
  slug: string;
  data?: BlockData;
  query?: Record<string, string | undefined>;
  builder?: boolean;
  children: React.ReactNode;
}) {
  if (builder) {
    const built = await builtPage(slug);
    if (built) return <BuiltDoc doc={built.doc} query={query} />;
  }
  const page = await livePage(slug);
  if (!page || !(page.blocks ?? []).length) return <>{children}</>;
  return <Blocks blocks={page.blocks} data={data ?? {}} />;
}
