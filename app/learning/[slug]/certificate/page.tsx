import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { siteUrl } from "@/lib/site";
import { Certificate } from "@/components/certificate";
import { CopyLink, PrintButton } from "../../forms";

export const metadata = { title: "Certificate, ExpatPreneurs Global" };

export default async function CertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { slug } = await params;
  const { new: fresh } = await searchParams;
  const member = await requireMember(`/learning/${slug}/certificate`);
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("id, slug, title, educator_id").eq("slug", slug).maybeSingle();
  if (!course) notFound();

  const { data: code } = await supabase.rpc("claim_certificate", { p_course: course.id });

  if (!code) {
    const { data: p } = await supabase.from("course_progress").select("lessons, done").eq("course_id", course.id).eq("profile_id", member.id).maybeSingle();
    return (
      <WorkspaceShell kind="member" nav="/learning">
        <div className="cert-wait">
          <span className="tile-mark tile-mark-ic tone-sun"><Ic name="star" /></span>
          <h1>Your certificate is waiting</h1>
          <p>
            It is issued when every lesson in {course.title} is done
            {p ? `. You have finished ${p.done} of ${p.lessons}.` : "."}
          </p>
          <Link className="btn btn-primary" href={`/learning/${slug}`}>
            Back to the course
          </Link>
        </div>
      </WorkspaceShell>
    );
  }

  const [{ data: cert }] = await Promise.all([supabase.rpc("certificate_lookup", { p_code: code })]);
  const c = (cert ?? [])[0] as { learner: string; course: string; educator: string | null; issued_at: string; signature_path?: string | null } | undefined;
  const link = `${siteUrl}/certificates/${code}`;

  return (
    <WorkspaceShell kind="member" nav="/learning">
      {fresh ? (
        <div className="cert-yay">
          <b>You finished {course.title}.</b>
          <span>Well done. Here is your certificate.</span>
        </div>
      ) : null}
      <div className="cert-do no-print">
        <Link className="btn btn-ghost" href={`/learning/${slug}`}>
          <Ic name="back" />
          The course
        </Link>
        <span className="spacer" />
        <CopyLink url={link} />
        <PrintButton />
      </div>
      <Certificate
        learner={c?.learner ?? member.full_name}
        course={c?.course ?? course.title}
        educator={c?.educator ?? null}
        issued={c?.issued_at ?? new Date().toISOString()}
        code={code as string}
        signature={c?.signature_path ? `/api/signature?code=${code}` : null}
      />
      <p className="muted small no-print" style={{ textAlign: "center", marginTop: 16 }}>
        Anybody can check it at {link.replace(/^https?:\/\//, "")}
      </p>
    </WorkspaceShell>
  );
}
