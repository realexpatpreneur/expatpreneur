import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireGlobal } from "@/lib/access";
import { Crumbs } from "@/components/crumbs";
import { SIGN_IN_AS_MINUTES } from "@/lib/sign-in-as";
import { SignInAsForm } from "./form";

export const metadata = { title: "Sign in as a member, the Global team" };

// Before a Global Admin signs in as a member: what it does, and why.
export default async function SignInAsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const me = await requireGlobal();

  const service = createAdminClient();
  const [{ data: member }, { data: theirRoles }] = await Promise.all([
    service.from("profiles").select("id, full_name").eq("id", id).maybeSingle(),
    service.from("member_roles").select("role").eq("profile_id", id).is("ended_at", null),
  ]);
  if (!member) notFound();
  const first = member.full_name.split(" ")[0] || member.full_name;
  const refused =
    id === me.userId
      ? "This is your own account."
      : (theirRoles ?? []).some((r) => r.role === "global_admin")
        ? "Nobody signs in as another member of the Global team."
        : null;

  return (
    <main className="wrap">
      <Crumbs trail={[["Members", "/global/members"], [member.full_name, `/global/members/${id}`], ["Sign in as"]]} />
      <h1>Sign in as {member.full_name}</h1>

      <div className="am-grid">
        <div className="am-col">
          <section className="am-card">
            <h3>What happens</h3>
            <ul className="sia-list">
              <li>You see the platform exactly as {first} does, with their Village, Circle, messages and settings.</li>
              <li>Anything you do is done as {first}. A message you send comes from them.</li>
              <li>You cannot change their email or password, leave the community for them, or pay, cancel or refund anything.</li>
              <li>{first} is not told. Your name, the reason and the times go in the audit log.</li>
              <li>
                It lasts {SIGN_IN_AS_MINUTES} minutes at most. Press &quot;Back to my account&quot; on the bar at the bottom of the
                screen when you are done.
              </li>
            </ul>
          </section>
        </div>
        <div className="am-col">
          <section className="am-card">
            <h3>Why</h3>
            {refused ? <div className="flag hold">{refused}</div> : <SignInAsForm memberId={id} firstName={first} />}
          </section>
        </div>
      </div>
    </main>
  );
}
