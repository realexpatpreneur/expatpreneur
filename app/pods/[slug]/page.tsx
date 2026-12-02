import { WorkspaceShell } from "@/components/workspace-shell";
import { GroupLayout } from "@/components/group-layout";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import { readableDate } from "@/lib/labels";
import { JoinBox } from "../../groups/forms";

export default async function PodPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const member = await requireMember("/pods");
  const supabase = await createClient();

  const { data: pod } = await supabase
    .from("pods")
    // whatsapp_url comes from pod_rooms now: the lead, the Global team,
    // and a paying member who has joined.
    .select("id, slug, name, purpose, lead_id, capacity, cadence, ends_on, status, created_at, updated_at")
    .eq("slug", slug)
    .maybeSingle();

  if (!pod) notFound();

  // The room link, if this reader is entitled to it.
  const { data: room } = await supabase
    .from("pod_rooms")
    .select("whatsapp_url")
    .eq("id", pod.id)
    .maybeSingle();

  const [{ data: members }, { data: size }, { data: lead }, { data: asks }] = await Promise.all([
    supabase.from("pod_members").select("profile_id").eq("pod_id", pod.id),
    supabase
      .from("pod_sizes")
      .select("members, places_left")
      .eq("pod_id", pod.id)
      .maybeSingle(),
    pod.lead_id
      ? supabase
          .from("profiles")
          .select("id, full_name, headline, avatar_url")
          .eq("id", pod.lead_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    // The member's own requests to join, newest first.
    supabase
      .from("join_requests")
      .select("id, status, answer, created_at")
      .eq("kind", "pod")
      .eq("thing_id", pod.id)
      .eq("profile_id", member.id)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  const latest = (asks ?? [])[0];

  const ids = (members ?? []).map((m) => m.profile_id);
  const { data: people } = ids.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, headline, avatar_url")
        .in("id", ids)
    : { data: [] };

  const joined = ids.includes(member.id);

  return (
    <WorkspaceShell kind="member" nav="/pods">
      <GroupLayout
        back={["/pods", "Pods"]}
        kicker={`Meets ${pod.cadence}, members from every Village${pod.ends_on ? `, until ${readableDate(pod.ends_on)}` : ""}`}
        status={pod.status}
        name={pod.name}
        about={pod.purpose}
        countLine={`${size?.members ?? 0} of ${pod.capacity} places taken`}
        people={joined ? people ?? [] : []}
        hiddenNote={
          joined
            ? null
            : "Who is in a Pod is shown to the people in it. Once the lead accepts you, you will see them."
        }
        lead={lead}
        explainer={{
          title: "What joining means",
          text: `Turning up ${pod.cadence}, saying what you are working on, and being asked about it next time. A Pod with people who drift is worse than no Pod.`,
        }}
        action={
          <>
            <JoinBox
              kind="pod"
              thingId={pod.id}
              slug={pod.slug}
              joined={joined}
              waiting={latest?.status === "waiting" ? { id: latest.id, at: latest.created_at } : null}
              declined={latest?.status === "declined" ? latest.answer || "-" : null}
              full={(size?.places_left ?? 0) <= 0}
              closed={pod.status === "closed" || pod.status === "paused"}
              isLead={pod.lead_id === member.id}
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
