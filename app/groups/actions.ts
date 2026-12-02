"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";

export type JoinState = { error?: string; done?: string };

type Kind = "pod" | "group";
const TABLE = { pod: "pods", group: "industry_groups" } as const;
const MEMBERS = { pod: "pod_members", group: "group_members" } as const;
const KEY = { pod: "pod_id", group: "group_id" } as const;
const PAGE = { pod: "pods", group: "groups" } as const;

const kindOf = (v: FormDataEntryValue | null): Kind => (v === "group" ? "group" : "pod");

// Pods and Industry Groups run across every Village, and their lead
// decides who joins. A member asks; the lead accepts or declines from the
// Pods and Groups workspace.
export async function askToJoin(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const kind = kindOf(formData.get("kind"));
  const slug = String(formData.get("slug") ?? "");
  if (!user) redirect(`/login?next=/${PAGE[kind]}/${slug}`);

  const id = String(formData.get("thing_id") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 600) || null;

  const { data: thing } = await supabase.from(TABLE[kind]).select("id, name, status, lead_id").eq("id", id).maybeSingle();
  if (!thing) return { error: "That is not there any more." };
  if (thing.status === "closed" || thing.status === "paused")
    return { error: `This ${kind === "pod" ? "Pod" : "Group"} is not taking anybody at the moment.` };

  if (kind === "pod") {
    const { data: seats } = await supabase.from("pod_sizes").select("places_left").eq("pod_id", id).maybeSingle();
    if ((seats?.places_left ?? 0) <= 0) return { error: "This Pod is full. Pods stay small on purpose." };
  }

  const { error } = await supabase.from("join_requests").insert({ kind, thing_id: id, profile_id: user.id, note });
  if (error) {
    return {
      error:
        error.code === "23505"
          ? "You have already asked. The lead will answer."
          : "That did not send. Joining is part of Village Membership.",
    };
  }

  // Tell the lead, with their name and the note.
  try {
    if (thing.lead_id && thing.lead_id !== user.id) {
      const { data: me } = await createAdminClient().from("profiles").select("full_name").eq("id", user.id).maybeSingle();
      await notify(
        thing.lead_id,
        kind,
        `${me?.full_name ?? "A member"} asked to join ${thing.name}`,
        note ?? "Accept or decline from the Pods and Groups workspace.",
        `/pods-and-groups/${kind}/${id}`
      );
    }
  } catch {
    // The request is in. Not telling the lead is not worth undoing it for.
  }

  revalidatePath(`/${PAGE[kind]}/${slug}`);
  revalidatePath("/pods-and-groups");
  return { done: "asked" };
}

export async function withdrawRequest(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const kind = kindOf(formData.get("kind"));
  const slug = String(formData.get("slug") ?? "");
  if (!user) redirect(`/login?next=/${PAGE[kind]}/${slug}`);

  await supabase
    .from("join_requests")
    .update({ status: "withdrawn" })
    .eq("id", String(formData.get("request_id") ?? ""))
    .eq("profile_id", user.id)
    .eq("status", "waiting");

  revalidatePath(`/${PAGE[kind]}/${slug}`);
  revalidatePath("/pods-and-groups");
  return { done: "withdrawn" };
}

export async function leave(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const kind = kindOf(formData.get("kind"));
  const slug = String(formData.get("slug") ?? "");
  if (!user) redirect(`/login?next=/${PAGE[kind]}/${slug}`);

  await supabase
    .from(MEMBERS[kind])
    .delete()
    .eq(KEY[kind], String(formData.get("thing_id") ?? ""))
    .eq("profile_id", user.id);

  revalidatePath(`/${PAGE[kind]}/${slug}`);
  return { done: "left" };
}
