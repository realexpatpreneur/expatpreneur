import { WorkspaceShell } from "@/components/workspace-shell";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import Link from "next/link";
import { Ic } from "@/components/icon";
import { signOut } from "@/app/settings/actions";

export const metadata = { title: "More, ExpatPreneurs Global" };

export default async function MemberMorePage() {
  const member = await requireMember("/more");
  const supabase = await createClient();

  // A member who runs something sees the way into their workspace here,
  // which on a phone is the only place it fits.
  const { data: roles } = await supabase
    .from("member_roles")
    .select("role")
    .eq("profile_id", member.id)
    .is("ended_at", null);

  const has = (role: string) => (roles ?? []).some((r) => r.role === role);
  const isAdmin = has("local_admin") || has("global_admin");
  const leads = has("circle_host");
  const runsPodsOrGroups = has("pod_lead") || has("industry_lead");

  type Item = [string, string, string];
  const groups: [string, Item[]][] = [
    [
      "Find",
      [
        ["/search", "Search", "search"],
        ["/directory", "Directory", "users"],
        ["/for-you", "For you", "sparkle"],
        ["/library", "Resources", "book"],
      ],
    ],
    [
      "Your Village and groups",
      [
        ...(member.circle_id ? ([[`/circles/${member.circle_id}`, "Your Circle", "rings"]] as Item[]) : []),
        ["/groups", "Industry Groups", "grid"],
        ["/pods", "Pods", "check"],
        ["/network", "The Global network", "globe"],
      ],
    ],
    [
      "Work",
      [
        ["/businesses", "Businesses", "briefcase"],
        ["/jobs", "Jobs and freelance", "tag"],
        ["/learning", "Learning", "book"],
        ["/markets", "Explore markets", "pin"],
        ["/market-exploration", "Market Exploration", "globe"],
      ],
    ],
    [
      "Media",
      [
        ["/media", "Stories", "book"],
        ["/watch", "Watch and Listen", "video"],
        ["/photos", "Photographs", "image"],
      ],
    ],
    [
      "You",
      [
        [`/members/${member.id}`, "My profile", "user"],
        ["/settings", "Settings", "gear"],
        ["/notifications", "Notifications", "bell"],
        ...(has("tester") ? ([["/testing", "Testing", "check"]] as Item[]) : []),
      ],
    ],
    [
      "Your workspaces",
      [
        ...(leads ? ([["/lead", "What you run", "star"]] as Item[]) : []),
        ...(runsPodsOrGroups ? ([["/pods-and-groups", "Pods and Groups you lead", "users"]] as Item[]) : []),
        ...(has("educator") ? ([["/educator", "Your teaching", "book"]] as Item[]) : []),
        ...(isAdmin ? ([["/admin", "Admin workspace", "shield"]] as Item[]) : []),
        ...(has("global_admin") ? ([["/global", "The Global team", "globe"]] as Item[]) : []),
      ],
    ],
  ];

  return (
    <WorkspaceShell kind="member" nav="/more">
        <section className="sec">
          <h1>More</h1>
        </section>

        {groups.map(([title, items]) =>
          items.length ? (
            <section className="sec mo-sec" key={title}>
              <h2 className="mo-h">{title}</h2>
              <div className="mo-grid">
                {items.map(([href, label, icon]) => (
                  <Link className="mo-tile" href={href} key={href}>
                    <span className="mo-ic">
                      <Ic name={icon} />
                    </span>
                    {label}
                    <Ic name="chev" className="ic mo-chev" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null
        )}

        <section className="sec">
          <form action={signOut}>
            <button className="btn btn-ghost" type="submit">
              <Ic name="logout" />
              Log out
            </button>
          </form>
        </section>
      </WorkspaceShell>
  );
}