import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// The Pods and Industry Groups a member leads, with who is in them and
// who is waiting to join. Read with the member's own connection first,
// so the rules decide what they lead; the names of the people in them
// are then read with the service connection, because they come from any
// Village.

export type Kind = "pod" | "group";

export type Thing = {
  kind: Kind;
  id: string;
  slug: string;
  name: string;
  about: string | null;
  status: string;
  cadence: string | null;
  capacity: number | null;
  ends_on: string | null;
  members: string[];
};

export type Ask = {
  id: string;
  kind: Kind;
  thing_id: string;
  profile_id: string;
  note: string | null;
  status: string;
  answer: string | null;
  created_at: string;
  decided_at: string | null;
};

export type Person = {
  id: string;
  full_name: string;
  headline: string | null;
  avatar_url: string | null;
  village: string | null;
};

export const KIND_WORD: Record<Kind, string> = { pod: "Pod", group: "Industry Group" };
export const STATUS_WORD: Record<string, string> = {
  forming: "Forming",
  open: "Open",
  full: "Full",
  paused: "Paused",
  closed: "Closed",
};
export const memberPage = (t: Pick<Thing, "kind" | "slug">) => `/${t.kind === "pod" ? "pods" : "groups"}/${t.slug}`;
export const leadPage = (t: Pick<Thing, "kind" | "id">) => `/pods-and-groups/${t.kind}/${t.id}`;

export async function whatILead(memberId: string) {
  const supabase = await createClient();
  const [{ data: pods }, { data: groups }] = await Promise.all([
    supabase
      .from("pods")
      .select("id, slug, name, purpose, status, cadence, capacity, ends_on")
      .eq("lead_id", memberId)
      .order("name"),
    supabase
      .from("industry_groups")
      .select("id, slug, name, description, status")
      .eq("lead_id", memberId)
      .order("name"),
  ]);
  const podIds = (pods ?? []).map((p) => p.id);
  const groupIds = (groups ?? []).map((g) => g.id);

  const [{ data: podMembers }, { data: groupMembers }, { data: asks }] = await Promise.all([
    podIds.length ? supabase.from("pod_members").select("pod_id, profile_id").in("pod_id", podIds) : Promise.resolve({ data: [] as { pod_id: string; profile_id: string }[] }),
    groupIds.length ? supabase.from("group_members").select("group_id, profile_id").in("group_id", groupIds) : Promise.resolve({ data: [] as { group_id: string; profile_id: string }[] }),
    podIds.length || groupIds.length
      ? supabase
          .from("join_requests")
          .select("id, kind, thing_id, profile_id, note, status, answer, created_at, decided_at")
          .in("thing_id", [...podIds, ...groupIds])
          .order("created_at", { ascending: false })
          .limit(400)
      : Promise.resolve({ data: [] as Ask[] }),
  ]);

  const things: Thing[] = [
    ...(pods ?? []).map((p) => ({
      kind: "pod" as const,
      id: p.id,
      slug: p.slug,
      name: p.name,
      about: p.purpose,
      status: p.status,
      cadence: p.cadence,
      capacity: p.capacity,
      ends_on: p.ends_on ?? null,
      members: (podMembers ?? []).filter((m) => m.pod_id === p.id).map((m) => m.profile_id),
    })),
    ...(groups ?? []).map((g) => ({
      kind: "group" as const,
      id: g.id,
      slug: g.slug,
      name: g.name,
      about: g.description,
      status: g.status,
      cadence: null,
      capacity: null,
      ends_on: null,
      members: (groupMembers ?? []).filter((m) => m.group_id === g.id).map((m) => m.profile_id),
    })),
  ];

  return { things, asks: (asks ?? []) as Ask[] };
}

// Names, photos and Villages for a set of people, from any Village.
export async function people(ids: string[]): Promise<Map<string, Person>> {
  const unique = [...new Set(ids)];
  if (!unique.length) return new Map();
  const service = createAdminClient();
  const [{ data: rows }, { data: villages }] = await Promise.all([
    service.from("profiles").select("id, full_name, headline, avatar_url, village_id").in("id", unique),
    service.from("villages").select("id, name"),
  ]);
  return new Map(
    (rows ?? []).map((r) => [
      r.id,
      {
        id: r.id,
        full_name: r.full_name,
        headline: r.headline,
        avatar_url: r.avatar_url,
        village: (villages ?? []).find((v) => v.id === r.village_id)?.name ?? null,
      },
    ])
  );
}
