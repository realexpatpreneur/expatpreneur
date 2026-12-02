import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { record } from "@/lib/audit";
import { AS_COOKIE, BACK_COOKIE, readSignedInAs } from "@/lib/sign-in-as";

// Ends a Global Admin's time signed in as a member: the member's session
// in this browser is signed out, and the Global Admin's own is put back.
// Reached from "Back to my account", and by the proxy once the hour is up.
async function end(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const store = await cookies();
  const back = store.get(BACK_COOKIE)?.value;
  const as = readSignedInAs(store.get(AS_COOKIE)?.value);
  store.delete(BACK_COOKIE);
  store.delete(AS_COOKIE);

  const supabase = await createClient();
  // Only this browser's session for the member; their own devices stay
  // signed in.
  await supabase.auth.signOut({ scope: "local" });

  if (!back) return NextResponse.redirect(`${origin}/login`);

  const { data, error } = await supabase.auth.refreshSession({ refresh_token: back });
  const memberPage = as ? `/global/members/${as.member}` : "/global/members";
  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?next=${encodeURIComponent(memberPage)}`);
  }

  if (as) {
    await record(data.user.id, "member.signed_in_as_ended", "profile", as.member, {
      minutes: Math.max(1, Math.round((Date.now() - as.since) / 60000)),
      by: searchParams.get("why") === "time" ? "the hour ran out" : "back to their own account",
    });
  }
  return NextResponse.redirect(`${origin}${memberPage}`);
}

export const GET = end;
export const POST = end;
