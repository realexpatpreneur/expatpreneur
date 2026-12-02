import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { signedInAs } from "@/lib/sign-in-as";

// A browser or phone turning message alerts on (POST) or off (DELETE).
// Each one is saved against the member who is signed in, and the access
// rules only let a member touch their own.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  // A Global Admin signed in as a member must not take the member's
  // alerts away with them on their own browser.
  if (await signedInAs()) return NextResponse.json({ ok: true });

  const body = await request.json().catch(() => null);
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (typeof endpoint !== "string" || !/^https:\/\//.test(endpoint) || typeof p256dh !== "string" || typeof auth !== "string") {
    return NextResponse.json({ error: "That subscription is not complete." }, { status: 400 });
  }

  // The same device signed in as somebody else hands the endpoint over.
  // An endpoint is a long secret address only that browser knows, so
  // clearing it whoever held it is safe.
  await createAdminClient().from("push_subscriptions").delete().eq("endpoint", endpoint);
  const { error } = await supabase.from("push_subscriptions").insert({
    profile_id: user.id,
    endpoint,
    p256dh,
    auth,
    device: String(request.headers.get("user-agent") ?? "").slice(0, 200),
  });
  if (error) {
    return NextResponse.json({ error: "Alerts could not be saved for this device." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: true });
  const body = await request.json().catch(() => null);
  if (typeof body?.endpoint === "string") {
    await supabase.from("push_subscriptions").delete().eq("endpoint", body.endpoint);
  }
  return NextResponse.json({ ok: true });
}
