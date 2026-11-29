import localFont from "next/font/local";
import { Seal, Frame, Watermark } from "@/components/cert-art-lazy";
import { siteUrl } from "@/lib/site";

// Kept with the site rather than fetched from Google, so a build never
// depends on another service being reachable.
const certSerif = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-500-italic.woff2", weight: "500", style: "italic" },
    { path: "./fonts/cormorant-garamond-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-600-italic.woff2", weight: "600", style: "italic" },
  ],
  variable: "--cert-serif",
  display: "swap",
});
const certScript = localFont({
  src: "./fonts/waterfall-latin-400-normal.woff2",
  variable: "--cert-script",
  display: "swap",
});

// The certificate itself, the same on the learner's page, in print and
// on the public page that checks it. Laid out like a printed security
// document: an engraved border, a seal drawn from the certificate's own
// code, and the address anyone can use to check it is real.
export function Certificate({
  learner,
  course,
  educator,
  issued,
  code,
  signature = null,
}: {
  learner: string;
  course: string;
  educator: string | null;
  issued: string;
  code: string;
  // The educator's own signature image, when they have uploaded one.
  signature?: string | null;
}) {
  const date = new Date(issued).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const signer = educator ?? "ExpatPreneurs Global";
  // People sign with their surname; the full name is printed below.
  const mark = educator ? (educator.trim().split(/\s+/).pop() ?? educator) : "ExpatPreneurs";
  const host = siteUrl.replace(/^https?:\/\//, "");

  return (
    <article className={`cert ${certSerif.variable} ${certScript.variable}`} aria-label={`Certificate for ${learner}`}>
      <div className="cert-in">
        <Frame code={code} />
        <div className="cert-wm" aria-hidden="true">
          <Watermark code={code} />
        </div>

        <div className="cert-brand">
          <span className="cert-mark">EP</span>
          <span>
            Expat<i>Preneurs</i> <small>Global</small>
          </span>
        </div>

        <p className="cert-kicker">
          <span className="cert-rule" aria-hidden="true" />
          Certificate of Completion
          <span className="cert-rule" aria-hidden="true" />
        </p>

        <p className="cert-this">This is to certify that</p>
        <h2 className="cert-name">{learner}</h2>
        <span className="cert-flourish" aria-hidden="true" />
        <p className="cert-this">has successfully completed the course</p>
        <h3 className="cert-course">{course}</h3>

        <div className="cert-foot">
          <div className="cert-sign">
            {signature ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="cert-sig-img" src={signature} alt={`Signature of ${signer}`} />
            ) : (
              <span className={`cert-hand${mark.length > 11 ? " long" : ""}`}>
                <span className="cert-hand-t">{mark}</span>
                {/* The strokes a quick signature is made of: a long line rising
                    under the name, a stroke up from its last letter, a thin
                    loop across the top and a wide oval below the end. */}
                <svg className="cert-swoosh" viewBox="0 0 125 100" preserveAspectRatio="none" aria-hidden="true">
                  <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                    <path vectorEffect="non-scaling-stroke" d="M-4 98 C 30 92, 80 72, 124 54" />
                    <path vectorEffect="non-scaling-stroke" d="M106 62 C 109 46, 112 28, 117 10" />
                    <path vectorEffect="non-scaling-stroke" d="M46 32 C 62 18, 100 9, 121 7 C 128 6, 127 12, 116 14 C 96 18, 66 26, 50 33" />
                    <path vectorEffect="non-scaling-stroke" d="M72 86 C 96 72, 128 70, 121 84 C 114 98, 76 104, 64 97 C 57 91, 76 81, 101 77" />
                  </g>
                </svg>
              </span>
            )}
            <span className="cert-line" />
            <b>{signer}</b>
            <small>{educator ? "Educator" : "Issued by"}</small>
          </div>
          <div className="cert-seal" aria-hidden="true">
            <Seal code={code} />
          </div>
          <div className="cert-sign">
            <span className="cert-date">{date}</span>
            <span className="cert-line" />
            <b>Date of completion</b>
            <small>Issued by ExpatPreneurs Global</small>
          </div>
        </div>

        <p className="cert-verify">
          <span>Certificate No. {code}</span>
          <span>
            Verify at {host}/certificates/{code}
          </span>
        </p>
      </div>
    </article>
  );
}
