import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";

// Whether Village Membership is paid for. One row in settings decides,
// the same row payments_on() reads in the database (0086), so the pages
// and the access rules cannot disagree.
//
// Payment is set aside for now, not discarded: with the switch off,
// everybody who is part of the network has what a paying member has,
// nobody is shown a price or a checkout, and Stripe, the plans and the
// founding seats all wait where they are. Putting the row back to 'on'
// brings every price, gate and checkout back unchanged.
//
// A missing row reads as on, so until 0086 has been run nothing changes,
// and the app never opens a door the database still keeps shut.
export const paymentsOn = cache(async function paymentsOn(): Promise<boolean> {
  try {
    const { data } = await createAdminClient()
      .from("settings")
      .select("value")
      .eq("key", "payments")
      .maybeSingle();
    return (data?.value ?? "on") !== "off";
  } catch {
    return true;
  }
});

// While payments are set aside the Membership page is hidden from the
// public rather than rewritten: it answers as if it does not exist, and
// every link to it is left out. Its words and prices stay exactly as
// they are, so switching payments back on brings it back unchanged.
export const MEMBERSHIP_PATH = "/membership";

export async function membershipHidden(): Promise<boolean> {
  return !(await paymentsOn());
}

// A list of [href, label] links without the Membership page, while it
// is hidden.
export async function withoutMembership<T extends readonly [string, ...unknown[]]>(
  links: T[]
): Promise<T[]> {
  if (!(await membershipHidden())) return links;
  return links.filter(([href]) => !href.startsWith(MEMBERSHIP_PATH));
}
