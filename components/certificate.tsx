import localFont from "next/font/local";
import { Seal, Frame, Watermark } from "@/components/cert-art-lazy";
import { siteUrl } from "@/lib/site";

// Kept with the site rather than fetched from Google, so a build never
// depends on another service being reachable.
const serif = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-500-italic.woff2", weight: "500", style: "italic" },
    { path: "./fonts/cormorant-garamond-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-600-italic.woff2", weight: "600", style: "italic" },
  ],
  variable: "--cert-serif",
  display: "swap",
});
const script = localFont({
  src: "./fonts/allison-latin-400-normal.woff2",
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
}: {
  learner: string;
  course: string;
  educator: string | null;
  issued: string;
  code: string;
}) {
  const date = new Date(issued).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const signer = educator ?? "ExpatPreneurs Global";
  const host = siteUrl.replace(/^https?:\/\//, "");

  return (
    <article className={`cert ${serif.variable} ${script.variable}`} aria-label={`Certificate for ${learner}`}>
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
            <span className={`cert-hand${signer.length > 16 ? " long" : ""}`}>
              <span className="cert-hand-t">{signer}</span>
              {/* The quick stroke a hand signature ends with: a long rise
                  under the name that loops back on itself. */}
              <svg className="cert-swoosh" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M2 38 C 80 33, 168 22, 258 13 C 298 9, 302 31, 254 35 C 204 39, 196 25, 238 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </span>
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
