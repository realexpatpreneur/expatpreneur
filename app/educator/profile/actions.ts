"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EducatorProfileState = { error?: string; done?: string };

const list = (value: FormDataEntryValue | null) =>
  String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// The profile shown on course pages. Separate from the member profile,
// because what makes somebody worth learning from is not what makes them
// worth meeting.
export async function saveEducatorProfile(
  _prev: EducatorProfileState,
  formData: FormData
): Promise<EducatorProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };

  const { error } = await supabase.from("educator_profiles").upsert(
    {
      profile_id: user.id,
      headline: String(formData.get("headline") ?? "").trim() || null,
      about: String(formData.get("about") ?? "").trim() || null,
      teaches_in: list(formData.get("teaches_in")),
      markets: list(formData.get("markets")),
    },
    { onConflict: "profile_id" }
  );

  if (error) return { error: error.message };

  revalidatePath("/educator/profile");
  return { done: "saved" };
}
export type SignatureState = { error?: string; done?: string };

// Records the signature the educator has just uploaded, and clears the
// one it replaces. The path must sit in their own folder.
export async function saveSignature(path: string): Promise<SignatureState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };
  if (!path.startsWith(`${user.id}/`) || path.includes("..")) return { error: "That file is not yours." };

  const { data: before } = await supabase
    .from("educator_profiles")
    .select("signature_path")
    .eq("profile_id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("educator_profiles")
    .upsert({ profile_id: user.id, signature_path: path }, { onConflict: "profile_id" });
  if (error) return { error: "Your signature did not save. Try again." };

  if (before?.signature_path && before.signature_path !== path) {
    await supabase.storage.from("signatures").remove([before.signature_path]);
  }
  revalidatePath("/educator/profile");
  return { done: "saved" };
}

// Takes the signature off; certificates go back to drawing one.
export async function removeSignature(): Promise<SignatureState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };

  const { data: before } = await supabase
    .from("educator_profiles")
    .select("signature_path")
    .eq("profile_id", user.id)
    .maybeSingle();
  if (!before?.signature_path) return { done: "removed" };

  const { error } = await supabase
    .from("educator_profiles")
    .update({ signature_path: null })
    .eq("profile_id", user.id);
  if (error) return { error: "That did not work. Try again." };

  await supabase.storage.from("signatures").remove([before.signature_path]);
  revalidatePath("/educator/profile");
  return { done: "removed" };
}
