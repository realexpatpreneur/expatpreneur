import { MembersView } from "@/app/admin/members/view";

export const metadata = { title: "Members and roles, the Global team" };

// The same list the Local Admins use, kept inside the Global workspace.
export default function GlobalMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; show?: string }>;
}) {
  return <MembersView searchParams={searchParams} base="/global/members" />;
}
