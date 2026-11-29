import Link from "next/link";
import { PublicPage } from "@/components/public-page";
import { createClient } from "@/lib/supabase/server";
import { Certificate } from "@/components/certificate";

export const metadata = { title: "Certificate, ExpatPreneurs Global" };

// Anybody holding the code can check a certificate is real.
export default async function CertificateCheckPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = /^[A-Za-z0-9]{6,20}$/.test(code)
    ? await supabase.rpc("certificate_lookup", { p_code: code })
    : { data: [] };
  const c = ((data ?? []) as { learner: string; course: string; slug: string; educator: string | null; issued_at: string; signature_path?: string | null }[])[0];

  return (
    <PublicPage>
      <div className="d-page">
        <section style={{ padding: "48px 0 88px" }}>
          <div className="d-wrap" style={{ maxWidth: 980 }}>
            {c ? (
              <>
                <p className="cert-ok">
                  <span>✓</span> A real certificate, issued by ExpatPreneurs Global.
                </p>
                <Certificate learner={c.learner} course={c.course} educator={c.educator} issued={c.issued_at} code={code.toUpperCase()} signature={c.signature_path ? `/api/signature?code=${code.toUpperCase()}` : null} />
                <p style={{ textAlign: "center", marginTop: 20 }}>
                  <Link className="d-ulink" href={`/learning/${c.slug}`}>
                    About the course
                  </Link>
                </p>
              </>
            ) : (
              <div style={{ textAlign: "center", padding: "64px 0" }}>
                <h1 className="d-h2">No certificate has that code</h1>
                <p className="d-body" style={{ marginTop: 12 }}>
                  Check the code on the certificate. It is ten letters and numbers.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </PublicPage>
  );
}
