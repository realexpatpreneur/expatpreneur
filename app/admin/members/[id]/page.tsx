import { MemberView } from "./view";

export default function AdminMemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  return <MemberView params={params} searchParams={searchParams} base="/admin/members" />;
}
