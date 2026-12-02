import { WorkspaceShell } from "@/components/workspace-shell";
import { GroupLayout } from "@/components/group-layout";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import { JoinBox } from "../forms";

export default async function GroupPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const member = await requireMember("/groups");
  const supabase = await createClient();

  const { data: group } = await supabase
    .from("industry_groups")
    // whatsapp_url is no longer a column a reader can take off this
    // table. group_rooms serves it to the lead, to the Global team, and
    // to a paying member who has joined, which is what the button below
    // already checked for in the interface alone.
    .select("id, slug, name, industry, description, lead_id, status, cover_url, created_at, updated_at")
    .eq("slug", slug)
    .maybeSingle();

  if (!group) notFound();

  // The room link, if this reader is entitled to it. An empty result is
  // the answer, not an error: it means lead no, Global no, joined and
  // paying no.
  const { data: room } = await supabase
    .from("group_rooms")
    .select("whatsapp_url")
    .eq("id", group.id)
    .maybeSingle();

  const [{ data: members }, { data: lead }, { data: asks }] = await Promise.all([
    supabase.from("group_members").select("profile_id").eq("group_id", group.id),
    group.lead_id
      ? supabase
          .from("profiles")
          .select("id, full_name, headline, avatar_url")
          .eq("id", group.lead_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("join_requests")
      .select("id, status, answer, created_at")
      .eq("kind", "group")
      .eq("thing_id", group.id)
      .eq("profile_id", member.id)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  const latest = (asks ?? [])[0];

  const ids = (members ?? []).map((m) => m.profile_id);
  const { data: people } = ids.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, headline, village_id, avatar_url")
        .in("id", ids)
        .limit(60)
    : { data: [] };

  const { data: villages } = await supabase.from("villages").select("id, name");
  const villageName = (id: string | null) =>
    villages?.find((v) => v.id === id)?.name ?? "";

  const joined = ids.includes(member.id);

  return (
    <WorkspaceShell kind="member" nav="/groups">
      <GroupLayout
        back={["/groups", "Industry Groups"]}
        kicker={group.industry}
        status={group.status}
        name={group.name}
        about={group.description}
        cover={group.cover_url}
        countLine={`${(people ?? []).length} ${(people ?? []).length === 1 ? "member" : "members"}, across every Village`}
        people={(people ?? []).map((p) => ({
          ...p,
          line: [p.headline, p.village_id ? villageName(p.village_id) : ""].filter(Boolean).join(". "),
        }))}
        lead={lead}
        explainer={{
          title: "What happens here",
          text: "Questions that only make sense inside the trade: suppliers, margins, licensing, the people worth knowing. Still no pitching.",
        }}
        action={
          <>
            <JoinBox
              kind="group"
              thingId={group.id}
              slug={group.slug}
              joined={joined}
              waiting={latest?.status === "waiting" ? { id: latest.id, at: latest.created_at } : null}
              declined={latest?.status === "declined" ? latest.answer || "-" : null}
              closed={group.status === "closed" || group.status === "paused"}
              isLead={group.lead_id === member.id}
              paid={isPaid(member)}
            />
            {joined && room?.whatsapp_url ? (
              <a className="btn btn-ghost" href={room.whatsapp_url} target="_blank" rel="noreferrer">
                Open the WhatsApp group
              </a>
            ) : null}
          </>
        }
      />
    </WorkspaceShell>
  );
}
