// What the server and the bar in the browser both need to know about a
// Global Admin signed in as a member. See lib/sign-in-as.ts.

export const AS_COOKIE = "ep_as";
export const BACK_COOKIE = "ep_as_back";
export const SIGN_IN_AS_MINUTES = 60;

export type SignedInAs = {
  admin: string;
  member: string;
  memberName: string;
  since: number;
  until: number;
};

export function readSignedInAs(value: string | undefined): SignedInAs | null {
  if (!value) return null;
  try {
    const v = JSON.parse(value) as SignedInAs;
    return v && typeof v.member === "string" && typeof v.until === "number" ? v : null;
  } catch {
    return null;
  }
}
