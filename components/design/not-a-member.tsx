import Link from "next/link";
import { FlowPage } from "@/components/design/flow-page";
import { PHOTO } from "@/components/design/parts";
import { signOut } from "@/app/settings/actions";

// Only enough of the address to tell which account this is, so a full
// address never sits on the page for anybody looking over a shoulder.
function masked(email: string | null | undefined) {
  if (!email || !email.includes("@")) return "this account";
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(3, Math.min(name.length - 2, 8)))}@${domain}`;
}

// Somebody signed in whose account has no member profile: usually an
// address other than the one their invitation went to, or a request that
// has not been approved yet. They see the website, not the member space,
// because none of the member space is theirs yet.
export function NotAMember({ email }: { email?: string | null }) {
  return (
    <FlowPage
      title="This account is not a member yet"
      lead={
        <>
          You are signed in as <b>{masked(email)}</b>, and there is no member profile on it.
          The profile is made when a Local Admin approves an invitation request.
        </>
      }
      photo={PHOTO.reader}
      photoAlt="A member reading invitation requests"
      card={{ title: "Read by a person", line: "Never by a machine" }}
    >
      <div style={{ display: "grid", gap: 12 }}>
        <Link className="d-btn d-btn-dark d-shine d-btn-wide" href="/apply/status">
          See where my request stands
        </Link>
        <Link className="d-btn d-btn-line d-shine d-btn-wide" href="/apply">
          Request an invitation
        </Link>
      </div>
      <div className="d-aside-note" style={{ marginTop: 28 }}>
        <b>Invited with another address?</b>
        Sign out, then sign in with the address the invitation went to.
        <form action={signOut} style={{ marginTop: 14 }}>
          <button className="d-btn d-btn-sm d-btn-line" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </FlowPage>
  );
}
