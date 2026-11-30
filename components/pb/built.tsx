import { pbData, type PbContext } from "@/lib/pb/data";
import type { PbDoc } from "@/lib/pb/types";
import { PbRender } from "./render";

// A built page on the public site: its rows loaded, then drawn. The two
// small markers let the site hide its header or footer on this page.
export async function BuiltDoc({ doc, query }: { doc: PbDoc; query?: PbContext["query"] }) {
  const data = await pbData(doc.nodes, { query });
  return (
    <>
      <PbRender doc={doc} data={data} />
      {doc.settings?.hideHeader ? <span className="pb-nohead" hidden /> : null}
      {doc.settings?.hideFooter ? <span className="pb-nofoot" hidden /> : null}
    </>
  );
}
