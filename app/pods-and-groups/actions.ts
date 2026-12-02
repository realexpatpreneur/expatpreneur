"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { notify } from "@/lib/notify";

export type PgState = { error?: string; done?: string };

type Kind = "pod" | "group";
const TABLE = { pod: "pods", group: "industry_groups" } as const;
const MEMBERS = { pod: "pod_members", group: "group_members" } as const;
const KEY = { pod: "pod_id", group: "group_id" } as const;
const PAGE = { pod: "pods", group: "groups" } as const;
const kindOf = (v: FormDataEntryValue | null): Kind => (v === "group" ? "group" : "pod");

function refresh(kind: Kind, id: string, slug?: string | null) {
  revalidatePath("/pods-and-groups");
  revalidatePath("/pods-and-groups/requests");
  revalidatePath(`/pods-and-groups/${kind}/${id}`);
  if (slug) revalidatePath(`/${PAGE[kind]}/${slug}`);
}

// Accepting or declining a request to join. The rules let only the lead
// of that Pod or Group (or the Global team) read or answer it, and only
// the lead put somebody in.
export async function decideRequest(_prev: PgState, formData: FormData): Promise<PgState> {
  const me = await requireMember("/pods-and-groups");
  const supabase = await createClient();
  const id = String(formData.get("request_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const answer = String(formData.get("answer") ?? "").trim().slice(0, 600) || null;

  const { data: ask } = await supabase
    .from("join_requests")
    .select("id, kind, thing_id, profile_id, status")
    .eq("id", id)
    .maybeSingle();
  if (!ask) return { error: "That request is not there any more." };
  if (ask.status !== "waiting") return { error: "That request has already been answered." };

  const kind = kindOf(ask.kind);
  const { data: thing } = await supabase.from(TABLE[kind]).select("id, slug, name").eq("id", ask.thing_id).maybeSingle();
  if (!thing) return { error: "That Pod or Group is not there any more." };

  if (decision === "accept") {
    const { error } = await supabase.from(MEMBERS[kind]).insert({ [KEY[kind]]: ask.thing_id, profile_id: ask.profile_id });
    if (error && error.code !== "23505") {
      return {
        error: /full/i.test(error.message)
          ? "The Pod is full. Make it bigger under Settings, or decline for now."
          : "That was refused. Only the lead of this Pod or Group can accept people into it.",
      };
    }
  }

  const { error: answerError } = await supabase
    .from("join_requests")
    .update({
      status: decision === "accept" ? "accepted" : "declined",
      answer,
      decided_by: me.id,
      decided_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (answerError) return { error: "That did not save. Try again." };

  try {
    await notify(
      ask.profile_id,
      kind,
      decision === "accept" ? `You are in ${thing.name}` : `${thing.name} could not take you this time`,
      answer ?? (decision === "accept" ? "The lead accepted your request." : null),
      `/${PAGE[kind]}/${thing.slug}`
    );
  } catch {
    // The decision stands either way.
  }

  refresh(kind, ask.thing_id, thing.slug);
  return { done: decision === "accept" ? "accepted" : "declined" };
}

export async function removeMember(_prev: PgState, formData: FormData): Promise<PgState> {
  await requireMember("/pods-and-groups");
  const supabase = await createClient();
  const kind = kindOf(formData.get("kind"));
  const thingId = String(formData.get("thing_id") ?? "");
  const profileId = String(formData.get("profile_id") ?? "");

  const { data: thing } = await supabase.from(TABLE[kind]).select("id, slug, name").eq("id", thingId).maybeSingle();
  const { error, count } = await supabase
    .from(MEMBERS[kind])
    .delete({ count: "exact" })
    .eq(KEY[kind], thingId)
    .eq("profile_id", profileId);
  if (error || !count) return { error: "That was refused. Only the lead can take somebody out." };

  try {
    if (thing) await notify(profileId, kind, `You are no longer in ${thing.name}`, null, `/${PAGE[kind]}/${thing.slug}`);
  } catch {
    // Done either way.
  }
  refresh(kind, thingId, thing?.slug);
  return { done: "removed" };
}

// The lead putting themselves in what they lead.
export async function joinMine(_prev: PgState, formData: FormData): Promise<PgState> {
  const me = await requireMember("/pods-and-groups");
  const supabase = await createClient();
  const kind = kindOf(formData.get("kind"));
  const thingId = String(formData.get("thing_id") ?? "");
  const { error } = await supabase.from(MEMBERS[kind]).insert({ [KEY[kind]]: thingId, profile_id: me.id });
  if (error && error.code !== "23505") return { error: /full/i.test(error.message) ? "It is full." : "That was refused." };
  refresh(kind, thingId);
  return { done: "joined" };
}

export async function saveSettings(_prev: PgState, formData: FormData): Promise<PgState> {
  await requireMember("/pods-and-groups");
  const supabase = await createClient();
  const kind = kindOf(formData.get("kind"));
  const id = String(formData.get("thing_id") ?? "");
  const status = String(formData.get("status") ?? "open");
  if (!["forming", "open", "full", "paused", "closed"].includes(status)) return { error: "Choose a status." };
  const link = String(formData.get("whatsapp_url") ?? "").trim();
  if (link && !/^https:\/\//.test(link)) return { error: "The WhatsApp link starts with https://" };

  const row: Record<string, unknown> =
    kind === "pod"
      ? {
          purpose: String(formData.get("about") ?? "").trim() || null,
          cadence: String(formData.get("cadence") ?? "monthly"),
          capacity: Math.max(3, Math.min(12, Number(formData.get("capacity") ?? 8) || 8)),
          ends_on: String(formData.get("ends_on") ?? "") || null,
          whatsapp_url: link || null,
          status,
        }
      : {
          description: String(formData.get("about") ?? "").trim() || null,
          whatsapp_url: link || null,
          status,
        };

  const { data, error } = await supabase.from(TABLE[kind]).update(row).eq("id", id).select("slug").maybeSingle();
  if (error || !data) return { error: "That did not save. Only the lead can change it." };
  refresh(kind, id, data.slug);
  return { done: "saved" };
}
