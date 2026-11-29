import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KindMark } from "@/components/tile";
import { Crumbs } from "@/components/crumbs";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { KIND_LOOK, kindLabel } from "@/lib/resources";

export const metadata = { title: "Resource, ExpatPreneurs Global" };

// One resource. A card in the library used to send a resource with no
// link back to the library filtered by its kind, so "Company setup in
// Dubai" opened a list of guides. It opens this page now: what it is,
// who shared it, and the link when there is one.
export default async function ResourcePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireMember(`/library/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const supabase = await createClient();
  const { data: resource } = await supabase
    .from("resources")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!resource) notFound();

  const [{ data: by }, { data: village }, { data: others }] = await Promise.all([
    resource.created_by
      ? supabase
          .from("profiles")
          .select("id, full_name, headline, avatar_url")
          .eq("id", resource.created_by)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    resource.village_id
      ? supabase.from("villages").select("name").eq("id", resource.village_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("resources")
      .select("id, title, kind, description, status")
      .neq("id", resource.id)
      .neq("status", "suggested")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  // The same kind first, then anything else, so a page is never a single
  // card on its own.
  const more = [...(others ?? [])]
    .sort((a, b) => Number(b.kind === resource.kind) - Number(a.kind === resource.kind))
    .slice(0, 4);

  const look = KIND_LOOK[resource.kind] ?? KIND_LOOK.guide;
  const label = kindLabel[resource.kind] ?? "Resource";
  const waiting = resource.status === "suggested";

  return (
    <WorkspaceShell kind="member" nav="/library">
      <Crumbs trail={[["Resources", "/library"], [resource.title]]} />
      <section className="biz-hero">
        <KindMark icon={look.icon} tone={look.tone} />
        <div className="biz-hero-t">
          <span className="tile-kicker">
            {[label, resource.all_villages ? "Every Village" : village?.name].filter(Boolean).join(" · ")}
          </span>
          <h1>{resource.title}</h1>
        </div>
        {resource.url ? (
          <div className="ws-head-act">
            <a className="btn btn-primary" href={resource.url} target="_blank" rel="noreferrer">
              {resource.kind === "recording" ? "Watch it" : "Open it"}
              <Ic name="external" />
            </a>
          </div>
        ) : null}
      </section>

      {waiting ? (
        <div className="flag hold" style={{ marginBottom: 16 }}>
          Waiting for your Local Admins. Nobody else sees it until they add it to the library.
        </div>
      ) : null}

      <div className="gside">
        <div className="panel">
          <h3>What it is</h3>
          <p style={{ whiteSpace: "pre-wrap", margin: "8px 0 0" }}>
            {resource.description || "Nothing written about it yet."}
          </p>
          {resource.url ? null : (
            <div className="rs-nolink">
              <Ic name="info" />
              <span>
                There is no link to this one yet. Ask the person who shared it, or your Local Admins.
              </span>
            </div>
          )}
        </div>

        <div className="stack">
          {by ? (
            <Link className="panel biz-owner" href={`/members/${by.id}`}>
              <Av name={by.full_name} src={by.avatar_url ?? null} />
              <span>
                <small>Shared by</small>
                <b>{by.full_name}</b>
                {by.headline ? <em>{by.headline}</em> : null}
              </span>
              <Ic name="arrowr" />
            </Link>
          ) : null}

          {more.length ? (
            <div className="panel">
              <h3>More like this</h3>
              <div className="rs-more">
                {more.map((item) => {
                  const itemLook = KIND_LOOK[item.kind] ?? KIND_LOOK.guide;
                  return (
                    <Link href={`/library/${item.id}`} key={item.id}>
                      <KindMark icon={itemLook.icon} tone={itemLook.tone} />
                      <span>
                        <b>{item.title}</b>
                        <small>{kindLabel[item.kind] ?? "Resource"}</small>
                      </span>
                    </Link>
                  );
                })}
              </div>
              <Link className="rs-all" href="/library">
                Every resource
                <Ic name="arrowr" />
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </WorkspaceShell>
  );
}
