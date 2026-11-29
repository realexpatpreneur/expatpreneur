import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Crumbs } from "@/components/crumbs";
import { requireMember } from "@/lib/member";
import { CreateCourseForm } from "../forms";

export const metadata = { title: "New course, ExpatPreneurs Global" };

// Starting a course has its own page: a few choices, with room to read
// them, rather than a form squeezed under a button.
export default async function NewCoursePage() {
  await requireMember("/educator/new");
  return (
    <WorkspaceShell kind="edu" nav="/educator">
      <Crumbs trail={[["Your teaching", "/educator"], ["New course"]]} />
      <div className="cb-start">
        <CreateCourseForm />
        <p className="muted small">
          Not ready? <Link href="/educator">Back to your teaching</Link>
        </p>
      </div>
    </WorkspaceShell>
  );
}
