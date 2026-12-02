"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireGlobal } from "@/lib/access";
import { record } from "@/lib/audit";
import { AS_COOKIE, BACK_COOKIE, SIGN_IN_AS_MINUTES, signedInAs, type SignedInAs } from "@/lib/sign-in-as";

export type SignInAsState = { error?: string };

// A Global Admin signs in as a member. Their own session is set aside so
// /as/end can put it back, and the member's session is made with a one
// time sign in link that is used here at once and never sent anywhere.
export async function signInAs(_prev: SignInAsState, formData: FormData): Promise<SignInAsState> {
  const me = await requireGlobal();
  const memberId = String(formData.get("member_id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);

  if (await signedInAs()) return { error: "You are already signed in as somebody. Go back to your own account first." };
  if (!/^[0-9a-f-]{36}$/.test(memberId)) return { error: "That member could not be found." };
  if (memberId === me.userId) return { error: "This is your own account." };
  if (reason.length < 10) return { error: "Say why, in a few words. It goes in the audit log." };

  const service = createAdminClient();
  const [{ data: found }, { data: profile }, { data: theirRoles }] = await Promise.all([
    service.auth.admin.getUserById(memberId),
    service.from("profiles").select("full_name").eq("id", memberId).maybeSingle(),
    service.from("member_roles").select("role").eq("profile_id", memberId).is("ended_at", null),
  ]);
  const email = found?.user?.email;
  if (!email) return { error: "This member has no sign in account yet, so there is nothing to sign in to." };
  if ((theirRoles ?? []).some((r) => r.role === "global_admin")) {
    return { error: "Nobody signs in as another member of the Global team." };
  }

  // The Global Admin's own session, to come back to.
  const supabase = await createClient();
  const {
    data: { session: mine },
  } = await supabase.auth.getSession();
  if (!mine?.refresh_token) return { error: "Your own session could not be read. Sign out, sign in again and try once more." };

  const { data: link, error: linkError } = await service.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) return { error: "The sign in system did not let that through. Try again in a minute." };

  const now = Date.now();
  const as: SignedInAs = {
    admin: me.userId,
    member: memberId,
    memberName: profile?.full_name ?? "this member",
    since: now,
    until: now + SIGN_IN_AS_MINUTES * 60 * 1000,
  };
  const options = {
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: SIGN_IN_AS_MINUTES * 60 + 3600,
  };
  const store = await cookies();
  store.set(BACK_COOKIE, mine.refresh_token, { ...options, httpOnly: true });
  store.set(AS_COOKIE, JSON.stringify(as), { ...options, httpOnly: false });

  const { error: otpError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (otpError) {
    store.delete(BACK_COOKIE);
    store.delete(AS_COOKIE);
    return { error: "The sign in system did not let that through. Try again in a minute." };
  }

  await record(me.userId, "member.signed_in_as", "profile", memberId, { reason, minutes: SIGN_IN_AS_MINUTES });
  redirect("/home");
}
