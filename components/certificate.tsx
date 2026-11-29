// The certificate itself, the same on the learner's page, in print and
// on the public page that checks it.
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
  return (
    <article className="cert" aria-label={`Certificate for ${learner}`}>
      <div className="cert-in">
        <div className="cert-brand">
          <span className="cert-mark">EP</span>
          <span>
            Expat<i>Preneurs</i> <small>Global</small>
          </span>
        </div>
        <p className="cert-kicker">Certificate of completion</p>
        <p className="cert-this">This certifies that</p>
        <h2 className="cert-name">{learner}</h2>
        <p className="cert-this">finished the course</p>
        <h3 className="cert-course">{course}</h3>
        <div className="cert-foot">
          <div>
            <b>{educator ?? "ExpatPreneurs Global"}</b>
            <small>{educator ? "Educator" : "Issued by"}</small>
          </div>
          <div className="cert-seal" aria-hidden="true">
            <span>EP</span>
          </div>
          <div>
            <b>{date}</b>
            <small>Code {code}</small>
          </div>
        </div>
      </div>
    </article>
  );
}
