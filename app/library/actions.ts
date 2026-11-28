"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentMember } from "@/lib/member";
import { notify } from "@/lib/notify";

export type SuggestState = { error?: string; done?: boolean };

// A member suggests a guide, template or recording for their Village. It
// waits for the Village's Local Admins, who are told, and goes into the
// library only when one of them puts it there.
export async function suggestResource(
  _prev: SuggestState,
  formData: FormData
): Promise<SuggestState> {
  const member = await currentMember();
  if (!member) return { error: "Sign in first." };
  if (!member.village_id) return { error: "You need a Village to suggest something to." };

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Give it a title." };
  const kind = String(formData.get("kind") ?? "guide");
  if (!["guide", "template", "recording"].includes(kind)) return { error: "Choose what it is." };

  const supabase = await createClient();
  const { error } = await supabase.from("resources").insert({
    title,
    kind,
    description: String(formData.get("description") ?? "").trim() || null,
    url: String(formData.get("url") ?? "").trim() || null,
    village_id: member.village_id,
    all_villages: false,
    created_by: member.id,
    status: "suggested",
  });
  if (error) return { error: "That could not be sent just now. Try again in a moment." };

  // The Village's Local Admins hear about it straight away.
  const service = createAdminClient();
  const { data: locals } = await service
    .from("member_roles")
    .select("profile_id")
    .eq("role", "local_admin")
    .eq("scope_id", member.village_id)
    .is("ended_at", null);
  for (const local of locals ?? []) {
    await notify(
      local.profile_id,
      "announcement",
      `${member.full_name} suggested a resource`,
      title,
      "/admin/resources"
    );
  }

  revalidatePath("/library");
  return { done: true };
}
