import { WorkspaceShell } from "@/components/workspace-shell";
import Link from "next/link";
import { myRoles } from "@/lib/roles";
import { Tile, Monogram, PageTop } from "@/components/tile";
import { Ic } from "@/components/icon";
import { createClient } from "@/lib/supabase/server";
import { requireMember, isPaid } from "@/lib/member";
import { Lock } from "@/components/lock";

export const metadata = { title: "Industry Groups, ExpatPreneurs Global" };

export default async function GroupsPage() {
  const member = await requireMember("/groups");
  const supabase = await createClient();

  const [{ data: groups }, { data: sizes }, { data: mine }] = await Promise.all([
    supabase
      .from("industry_groups")
      .select("id, slug, name, industry, description, status, lead_id")
      .neq("status", "closed")
      .order("name"),
    supabase.from("group_sizes").select("group_id, members"),
    supabase.from("group_members").select("group_id").eq("profile_id", member.id),
  ]);

  // Hubs are part of Village Membership. The list stays visible, because
  // finding your trade here is part of what brings people in.
  const paid = isPaid(member);
  const joined = new Set((mine ?? []).map((m) => m.group_id));
  const sizeOf = (id: string) =>
    sizes?.find((s) => s.group_id === id)?.members ?? 0;

  return (
    <WorkspaceShell kind="member" nav="/groups">
        <PageTop
          title="Industry Groups"
          lead="The people in your trade, across every Village."
          action={
            (await myRoles()).globalAdmin ? (
              <Link className="btn btn-primary" href="/global/groups">
                <Ic name="plus" />
                New group
              </Link>
            ) : null
          }
        />
        {paid ? null : (
          <Lock style={{ marginBottom: 20 }}>
            Joining an Industry Hub is part of Village Membership.
          </Lock>
        )}

        <section className="sec">
          {(groups ?? []).length === 0 ? (
            <div className="tiles-empty">
              <Ic name="users" />
              <div>None open yet.</div>
            </div>
          ) : (
            <div className="tiles">
              {(groups ?? []).map((group) => (
                <Tile
                  key={group.id}
                  href={`/groups/${group.slug}`}
                  mark={<Monogram name={group.name} />}
                  kicker={group.industry}
                  title={group.name}
                  text={group.description}
                  foot={
                    <>
                      <Ic name="users" />
                      {paid ? `${sizeOf(group.id)} ${sizeOf(group.id) === 1 ? "member" : "members"}` : "Open to Village Members"}
                      {joined.has(group.id) ? " · You are in" : ""}
                    </>
                  }
                />
              ))}
            </div>
          )}
        </section>
      </WorkspaceShell>
  );
}