import { AddPeopleView } from "./view";

export const metadata = { title: "Add people, Local Admin" };

export default function ReEnrolmentPage({
  searchParams,
}: {
  searchParams: Promise<{ village?: string; show?: string; q?: string }>;
}) {
  return <AddPeopleView searchParams={searchParams} base="/admin/re-enrolment" />;
}
