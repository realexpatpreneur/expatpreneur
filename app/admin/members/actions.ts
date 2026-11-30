"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/access";
import { sendEmailToMember, sendTemplate, url } from "@/lib/email";
import { record } from "@/lib/audit";
import { notify } from "@/lib/notify";

export type MemberAdminState = { error?: string };

export async function updateMember(
  _prev: MemberAdminState,
  formData: FormData
): Promise<MemberAdminState> {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id"));
  const circleId = String(formData.get("circle_id") || "") || null;

  const { data: before } = await supabase
    .from("profiles")
    .select("circle_id, complimentary")
    .eq("id", id)
    .maybeSingle();

  // Complimentary membership is the way somebody has everything a Village
  // Member has without paying for it: the Global team, Local Admins, Pod
  // Leaders, Hub hosts, and the members who were here before this site.
  // Who granted it and when are kept, so a later admin can see.
  const complimentary = formData.get("complimentary") === "on";
  const reason = String(formData.get("complimentary_reason") ?? "").trim();
  const wasComplimentary = Boolean(before?.complimentary);

  const changes: Record<string, unknown> = {
    circle_id: circleId,
    status: String(formData.get("status") ?? "active"),
    plan: String(formData.get("plan") ?? "member"),
    complimentary,
    complimentary_reason: complimentary ? reason || null : null,
  };

  if (complimentary && !wasComplimentary) {
    changes.complimentary_by = admin.userId;
    changes.complimentary_at = new Date().toISOString();
  }
  if (!complimentary && wasComplimentary) {
    changes.complimentary_by = null;
    changes.complimentary_at = null;
  }

  const { error } = await supabase
    .from("profiles")
    .update(changes)
    .eq("id", id);

  if (error) return { error: error.message };

  await record(admin.userId, "member.updated", "profile", id, {
    circle_id: circleId,
    status: String(formData.get("status") ?? "active"),
    plan: String(formData.get("plan") ?? "member"),
    complimentary,
    complimentary_reason: complimentary ? reason || null : null,
  });

  // Moving someone between Circles means the WhatsApp groups change too.
  if (circleId && before?.circle_id !== circleId) {
    const { data: circle } = await supabase
      .from("circles")
      .select("name, village_id")
      .eq("id", circleId)
      .maybeSingle();

    await supabase.from("whatsapp_tasks").insert({
      village_id: circle?.village_id ?? admin.homeVillageId,
      profile_id: id,
      kind: before?.circle_id ? "move" : "add",
      group_name: circle?.name ?? "Village group",
    });

    // And the member is told, which until now they were not. This is
    // the moment somebody actually joins: before a Circle they are a
    // name in a list.
    // Email addresses are not granted to the member's own connection, so
    // asking for one through it failed the whole query. They are read
    // with the service connection, on the server only.
    const { data: person } = await createAdminClient()
      .from("profiles")
      .select("email, full_name")
      .eq("id", id)
      .maybeSingle();

    await notify(
      id,
      "announcement",
      before?.circle_id ? "You have moved Circle" : "You are in a Circle",
      `${circle?.name ?? "Your Circle"} is your home base.`,
      "/my-circle"
    );

    await sendTemplate(
      "circle",
      person?.email ?? null,
      {
        name: (person?.full_name ?? "there").split(" ")[0],
        circle: circle?.name ?? "your Circle",
        link: url("/my-circle"),
      },
      {
        subject: before?.circle_id
          ? `You have moved to ${circle?.name ?? "a new Circle"}`
          : `You are in ${circle?.name ?? "a Circle"}`,
        title: circle?.name ?? "Your Circle",
        lines: [
          before?.circle_id
            ? "Your Local Admin has moved you, and the WhatsApp groups will follow within a day or so."
            : "This is your home base: up to fifty members who meet, ask and answer each other.",
          "Your Local Admin adds you to the WhatsApp group by hand, so give it a day.",
        ],
        action: { label: "Open your Circle", href: url("/my-circle") },
      },
      { profileId: id, kind: "announcements" }
    );
  }

  // Back to the workspace the save was made from. Only the two known
  // places, so the field cannot send anybody anywhere else.
  const base = formData.get("base") === "/global/members" ? "/global/members" : "/admin/members";
  revalidatePath("/admin/members");
  revalidatePath("/global/members");
  redirect(`${base}/${id}?done=1`);
}

export async function saveCircle(
  _prev: MemberAdminState,
  formData: FormData
): Promise<MemberAdminState> {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const row = {
    name: String(formData.get("name") ?? "").trim(),
    whatsapp_url: String(formData.get("whatsapp_url") ?? "").trim() || null,
    status: String(formData.get("status") ?? "preparing"),
    // The banner (0088). Empty clears it.
    cover_url: String(formData.get("cover_url") ?? "").trim() || null,
  };

  if (!row.name) return { error: "A Circle needs a name." };

  if (id) {
    const { error } = await supabase.from("circles").update(row).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const villageId =
      String(formData.get("village_id") ?? "") ||
      admin.homeVillageId ||
      admin.villageIds[0];
    const { error } = await supabase
      .from("circles")
      .insert({ ...row, village_id: villageId });
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/circles");
  redirect("/admin/circles?done=1");
}

export async function completeWhatsappTask(
  _prev: MemberAdminState,
  formData: FormData
): Promise<MemberAdminState> {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("whatsapp_tasks")
    .update({ done_at: new Date().toISOString(), done_by: admin.userId })
    .eq("id", String(formData.get("task_id")));

  if (error) return { error: error.message };

  revalidatePath("/admin/whatsapp");
  return {};
}

export async function sendAnnouncement(
  _prev: MemberAdminState,
  formData: FormData
): Promise<MemberAdminState> {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !body) return { error: "A title and the message are needed." };

  const { error } = await supabase.from("announcements").insert({
    village_id: admin.homeVillageId ?? admin.villageIds[0] ?? null,
    author_id: admin.userId,
    audience: String(formData.get("audience") ?? "village"),
    title,
    body,
    sent_at: new Date().toISOString(),
  });

  if (error) return { error: error.message };

  // Everyone active in the Village hears it once, on the platform and by
  // email.
  const villageId = admin.homeVillageId ?? admin.villageIds[0] ?? null;
  const { data: members } = villageId
    ? await supabase
        .from("member_records")
        .select("id, email, full_name")
        .eq("village_id", villageId)
        .eq("status", "active")
    : { data: [] };

  for (const member of members ?? []) {
    await notify(member.id, "announcement", title, body.slice(0, 120), "/home");
    await sendEmailToMember(
      member.id,
      "announcements",
      member.email,
      title,
      title,
      [body],
      { label: "Open the platform", href: url("/home") }
    );
  }

  revalidatePath("/admin/announcements");
  redirect("/admin/announcements?done=1");
}