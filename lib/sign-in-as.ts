import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// A Global Admin signed in as a member, for support or to find out why
// something is not working for them.
//
// The Global Admin's own session is set aside in BACK_COOKIE, which the
// browser cannot read, and the member's session takes its place, so
// every page and every rule behaves exactly as it does for the member.
// AS_COOKIE only carries who and until when, for the bar at the bottom
// of the screen, and holds nothing that signs anybody in.
//
// It lasts an hour at most. After that the proxy sends the browser to
// /as/end, which signs the member's session out and puts the Global
// Admin's back. The member is not told; the start and the end go in the
// audit log.

export { AS_COOKIE, BACK_COOKIE, SIGN_IN_AS_MINUTES, readSignedInAs, type SignedInAs } from "@/lib/sign-in-as-shared";
import { AS_COOKIE, BACK_COOKIE, readSignedInAs } from "@/lib/sign-in-as-shared";

export async function signedInAs() {
  const store = await cookies();
  return store.get(BACK_COOKIE) ? readSignedInAs(store.get(AS_COOKIE)?.value) : null;
}

// For what only the member should ever do themselves: their sign in
// details, leaving, and anything that moves money.
export async function blockWhileSignedInAs() {
  if (await signedInAs()) redirect("/as/blocked");
}
