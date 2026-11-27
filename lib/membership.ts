import { createAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";

// The moment membership begins while payments are set aside.
//
// With payments on, this moment is the Stripe webhook: the payment lands,
// an invited person becomes active, the Circle their Local Admin chose
// while approving them is given, the WhatsApp task is raised and the
// Local Admins are told. That code is left exactly as it is, so turning
// payments back on changes nothing there.
//
// With payments off there is no payment to wait for, so the same steps
// run here when an approved person finishes their profile. The curation
// is untouched: nobody reaches this without a Local Admin approving them
// first, because only an approval makes somebody invited.
//
// Returns false when the person was not invited, so a caller can tell a
// fresh member from somebody who was already in.
export async function beginMembership(profileId: string): Promise<boolean> {
  const service = createAdminClient();

  const { data: joining } = await service
    .from("profiles")
    .select("status, circle_id, village_id, full_name")
    .eq("id", profileId)
    .maybeSingle();

  if (joining?.status !== "invited") return false;

  // The Circle chosen on approval waits on the newest application, the
  // same place the webhook looks.
  const { data: applications } = await service
    .from("applications")
    .select("circle_id, created_at")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(1);

  const chosen = applications?.[0]?.circle_id ?? null;
  const becoming: Record<string, unknown> = { status: "active" };

  // Only if it still has room. 0080 holds the fifty, and a full Circle
  // must not stop somebody becoming a member: they arrive unplaced and
  // their Local Admin places them, as when no Circle was chosen.
  if (chosen && !joining.circle_id) {
    const { data: room } = await service
      .from("circle_capacity")
      .select("places_left")
      .eq("circle_id", chosen)
      .maybeSingle();
    if ((room?.places_left ?? 0) > 0) becoming.circle_id = chosen;
  }

  const { error } = await service.from("profiles").update(becoming).eq("id", profileId);
  if (error) throw new Error(`Could not start the membership: ${error.message}`);

  if (becoming.circle_id) {
    const { data: circle } = await service
      .from("circles")
      .select("name")
      .eq("id", becoming.circle_id as string)
      .maybeSingle();
    await service.from("whatsapp_tasks").insert({
      village_id: joining.village_id ?? null,
      profile_id: profileId,
      kind: "add",
      group_name: circle?.name ?? "Village group",
    });
  }

  await notify(
    profileId,
    "membership",
    "Your membership is live",
    "Welcome in. Your Village, its members and its events are open to you now.",
    "/home"
  );

  if (joining.village_id) {
    const { data: locals } = await service
      .from("member_roles")
      .select("profile_id")
      .eq("role", "local_admin")
      .eq("scope_id", joining.village_id)
      .is("ended_at", null);

    for (const local of locals ?? []) {
      await notify(
        local.profile_id,
        "announcement",
        `${joining.full_name ?? "A new member"} has joined`,
        "They finished their profile, so their membership is live. The WhatsApp group is the part only you can do.",
        `/admin/members/${profileId}`
      );
    }
  }

  return true;
}
