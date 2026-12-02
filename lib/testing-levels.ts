// The levels a test task can be for, and which levels a tester tests.
// Kept apart from lib/testing.ts so pages that run in the browser can use
// them too.

export const LEVELS = ["Visitor", "Member", "Local Admin", "Educator", "Pods and Groups", "Global Admin"] as const;
export const KINDS = ["Start here", "Visual flow", "Functionality"];

// Which levels a tester tests, from the roles they hold. Every tester
// tests the member space. On top of that, the Global team tests
// everything; a Local Admin tests their Village and the Educator space;
// an Educator tests the Educator space; a Pod or Group lead tests Pods
// and Groups. A tester with none of these also tests as a visitor. Kept
// the same as tester_levels() in 0110.
export function levelsFor(roles: string[]): string[] {
  if (roles.includes("global_admin")) return [...LEVELS];
  const out = new Set<string>();
  if (roles.includes("local_admin")) {
    out.add("Local Admin");
    out.add("Educator");
  }
  if (roles.includes("educator")) out.add("Educator");
  if (roles.includes("pod_lead") || roles.includes("industry_lead")) out.add("Pods and Groups");
  if (!out.size) out.add("Visitor");
  out.add("Member");
  return LEVELS.filter((l) => out.has(l));
}

export const LEVEL_ABOUT: Record<string, string> = {
  Visitor: "The public website, not signed in",
  Member: "The member workspace",
  "Local Admin": "Running a Village",
  Educator: "Writing and selling courses",
  "Pods and Groups": "Leading a Pod or an Industry Group",
  "Global Admin": "Running the whole network",
  Other: "Tasks without a level",
};
