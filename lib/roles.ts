import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/member";

// Which keeping roles the signed in person holds, so a member page can
// show its "add" button to the people who are allowed to add there.
// The database rules still decide what is saved; this only decides
// whether the button is shown.
export const myRoles = cache(async function myRoles(): Promise<{
  localAdmin: boolean;
  globalAdmin: boolean;
}> {
  const user = await currentUser();
  if (!user) return { localAdmin: false, globalAdmin: false };
  const supabase = await createClient();
  const { data } = await supabase
    .from("member_roles")
    .select("role")
    .eq("profile_id", user.id)
    .in("role", ["local_admin", "global_admin"])
    .is("ended_at", null);
  const roles = (data ?? []).map((r) => r.role);
  return {
    localAdmin: roles.includes("local_admin") || roles.includes("global_admin"),
    globalAdmin: roles.includes("global_admin"),
  };
});
