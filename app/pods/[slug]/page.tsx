import { WorkspaceShell } from "@/components/workspace-shell";
import { GroupLayout } from "@/components/group-layout";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { JoinPodButton } from "../../groups/forms";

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
    .select("id, slug, name, purpose, village_id, lead_id, capacity, cadence, status, created_at, updated_at")
    .eq("slug", slug)
    .maybeSingle();

  if (!pod) notFound();

  // The room link, if this reader is entitled to it.
  const { data: room } = await supabase
    .from("pod_rooms")
    .select("whatsapp_url")
    .eq("id", pod.id)
    .maybeSingle();

  const [{ data: members }, { data: size }, { data: lead }] = await Promise.all([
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
  ]);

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
        kicker={`Meets ${pod.cadence}`}
        status={pod.status}
        name={pod.name}
        about={pod.purpose}
        countLine={`${size?.members ?? 0} of ${pod.capacity} places taken`}
        people={joined ? people ?? [] : []}
        hiddenNote={
          joined
            ? null
            : "Who is in a Pod is shown to the people in it. Join and you will see them."
        }
        lead={lead}
        explainer={{
          title: "What joining means",
          text: `Turning up ${pod.cadence}, saying what you are working on, and being asked about it next time. A Pod with people who drift is worse than no Pod.`,
        }}
        action={
          <>
            <JoinPodButton
              podId={pod.id}
              slug={pod.slug}
              joined={joined}
              full={(size?.places_left ?? 0) <= 0}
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
