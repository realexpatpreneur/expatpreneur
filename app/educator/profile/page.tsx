import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { EducatorProfileForm, SignatureForm } from "./forms";
import { Crumbs } from "@/components/crumbs";

export const metadata = { title: "Educator profile, ExpatPreneurs Global" };

export default async function EducatorProfilePage() {
  const member = await requireMember("/educator/profile");
  const supabase = await createClient();

  const [{ data: profile }, { data: courses }] = await Promise.all([
    supabase
      .from("educator_profiles")
      // Every column, so the page keeps working before the signature column exists.
      .select("*")
      .eq("profile_id", member.id)
      .maybeSingle(),
    supabase
      .from("courses")
      .select("slug, title, status, review")
      .eq("educator_id", member.id)
      .eq("status", "published")
      .limit(1),
  ]);

  const live = (courses ?? [])[0];

  return (
    <WorkspaceShell kind="edu" nav="/educator/profile">
        <section className="sec">
          <Crumbs trail={[["Your courses", "/educator"], ["Educator profile"]]} />
          <h1>Educator profile</h1>
          <p className="lead">
            What a learner reads about you on a course page.
          </p>
          {live ? (
            <p>
              <Link className="btn btn-ghost" href={`/learning/${live.slug}`}>
                View a course page
              </Link>
            </p>
          ) : null}
        </section>

        <section className="sec">
          <div className="gside">
            <div style={{ display: "grid", gap: 18, minWidth: 0 }}>
              <EducatorProfileForm profile={profile} name={member.full_name} />
              <SignatureForm has={Boolean(profile?.signature_path)} />
            </div>

            <div className="panel panel-wash">
              <h3>Why this is separate</h3>
              <p className="muted small" style={{ marginTop: 8 }}>
                Your member profile is about who you are in the network. This
                one is about why somebody should spend an evening learning
                from you, which is a different question and usually a shorter
                answer.
              </p>
            </div>
          </div>
        </section>
      </WorkspaceShell>
  );
}