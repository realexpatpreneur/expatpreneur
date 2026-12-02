import { AddPeopleView } from "@/app/admin/re-enrolment/view";

export const metadata = { title: "Add people, the Global team" };

// The same page the Local Admins use, kept inside the Global workspace,
// with every Village to choose from.
export default function GlobalAddPeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ village?: string; show?: string; q?: string }>;
}) {
  return <AddPeopleView searchParams={searchParams} base="/global/add-people" />;
}
