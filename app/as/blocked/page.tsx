import { PublicPage } from "@/components/public-page";

export const metadata = { title: "Not while signed in as a member" };

// Where an action lands when only the member themselves may do it.
export default function BlockedPage() {
  return (
    <PublicPage>
      <section className="pubsec hero hero-center" style={{ paddingBottom: 72 }}>
        <h1>Only the member can do that</h1>
        <p className="lead">
          While you are signed in as somebody else, their email and password, leaving the community, and anything that pays,
          cancels or refunds stay with them. Nothing was changed.
        </p>
        <div className="ctas" style={{ justifyContent: "center" }}>
          {/* A form, not a link: a link can be fetched ahead of a click,
              which would end the session early. */}
          <form action="/as/end" method="post" style={{ margin: 0, display: "contents" }}>
            <button className="btn btn-primary" type="submit" style={{ margin: 0 }}>
              Back to my account
            </button>
          </form>
          <form action="/home" method="get" style={{ margin: 0, display: "contents" }}>
            <button className="btn btn-ghost" type="submit" style={{ margin: 0 }}>
              Back to their home page
            </button>
          </form>
        </div>
      </section>
    </PublicPage>
  );
}
