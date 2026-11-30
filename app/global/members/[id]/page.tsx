import { MemberView } from "@/app/admin/members/[id]/view";

export const metadata = { title: "A member, the Global team" };

// One member inside the Global workspace, where their roles can be given
// and ended from the same page.
export default function GlobalMemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  return <MemberView params={params} searchParams={searchParams} base="/global/members" />;
}
