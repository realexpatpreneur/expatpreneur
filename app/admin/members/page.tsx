import { MembersView } from "./view";

export const metadata = { title: "Members, Admin" };

export default function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; show?: string }>;
}) {
  return <MembersView searchParams={searchParams} base="/admin/members" />;
}
