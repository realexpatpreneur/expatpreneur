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
