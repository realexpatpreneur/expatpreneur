import Link from "next/link";
import { currentMember, currentUser, currentRoles, workspacesFor } from "@/lib/member";
import { membershipHidden, MEMBERSHIP_PATH } from "@/lib/payments";
import { createClient } from "@/lib/supabase/server";
import { Ic } from "@/components/icon";
import { SidebarToggle } from "@/components/sidebar-toggle";
import { TopSearch } from "@/components/top-search";
import { WorkspaceNav } from "@/components/workspace-nav";
import { Av } from "@/components/bits";
import { WORKSPACE_START } from "@/components/spaces";
import { MessageAlerts } from "@/components/message-alerts";

// What the workspace calls itself on a phone, where the bar sits under
// the site header and repeating the wordmark would say nothing.
const WORKSPACE_NAME: Record<string, string> = {
  member: "Your space",
  admin: "Local Admin",
  global: "Global team",
  lead: "Leader tools",
  pg: "Pods and Groups",
  edu: "Educator",
};

// The workspace: one sidebar with every page in it, a slim bar across
// the top for search and posting, the page, and the tabs that take the
// sidebar's place on a phone.
export async function WorkspaceShell({
  kind = "member",
  name,
  searchHref,
  searchText,
  switchTo,
  children,
}: {
  kind?: "member" | "admin" | "global" | "lead" | "pg" | "edu";
  nav?: string;
  name?: string;
  searchHref?: string;
  searchText?: string;
  switchTo?: [string, string];
  children: React.ReactNode;
}) {
  // The shell knows who is signed in, so no page has to pass it along.
  // The same lookup the header and the page use, so the shell costs
  // nothing extra.
  // Who they are, their roles and the unread count are fetched side by
  // side rather than one after another: the count only needs their id,
  // which the signed session already holds.
  const user = await currentUser();
  const [member, roles, unread] = await Promise.all([
    name ? Promise.resolve(null) : currentMember(),
    currentRoles(),
    user
      ? createClient()
          .then((supabase) =>
            supabase
              .from("notifications")
              .select("id", { count: "exact", head: true })
              .eq("profile_id", user.id)
              .is("read_at", null)
          )
          .then(({ count }) => count ?? 0)
      : Promise.resolve(0),
  ]);
  const who: string = name ?? member?.full_name ?? "You";
  const face = member?.avatar_url ?? null;

  const dark = kind === "admin" || kind === "global";
  const home = WORKSPACE_START[kind] ?? "/home";

  return (
    <div className={`mapp v2 ws no-rail ${dark ? "admin" : ""} shell-${kind}`}>
      <WorkspaceNav
        kind={kind}
        name={who}
        dark={dark}
        avatar={face}
        workspaces={workspacesFor(roles)}
        hidden={[
          ...((await membershipHidden()) ? [MEMBERSHIP_PATH] : []),
          ...(roles.includes("tester") ? [] : ["/testing"]),
        ]}
        sub={kind === "member" && member?.villageName ? `${member.villageName} Village` : undefined}
      />

      <div className="mmain">
        <header className="mtop">
        <SidebarToggle />
          <Link className="logo mlogo" href={home}>
            <span className={`mark${dark ? " alt" : ""}`} aria-hidden="true">
              EP
            </span>
            {WORKSPACE_NAME[kind] ?? "Your space"}
          </Link>
          <TopSearch
            action={searchHref ?? "/search"}
            placeholder={searchText ?? "Search people, businesses, events"}
          />
          <span className="spacer" />
          {/* Always one small way back to the public website, from any
              workspace page, on a phone as well as a computer. */}
          <Link className="ws-site" href="/" title="Go to the website">
            <Ic name="globe" />
            <span>Website</span>
          </Link>
          {switchTo ? (
            <Link className="btn btn-ghost btn-sm hide-m" href={switchTo[1]}>
              {switchTo[0]}
            </Link>
          ) : null}
          {kind === "member" ? (
            <Link className="btn btn-primary m-postbtn hide-m" href="/village/new">
              <Ic name="plus" />
              Post an Ask or Offer
            </Link>
          ) : null}
          {/* The dot was rendered unconditionally, on every member page,
              for ever. Nothing counted anything, and /notifications marks
              everything read as soon as it is opened, so it said there was
              something new whether or not there was, which is the same as
              saying nothing. */}
          <Link className="iconbtn" aria-label="Notifications" href="/notifications">
            <Ic name="bell" />
            {unread > 0 ? <span className="dot" /> : null}
          </Link>
          <Link className="show-m" href="/more">
            <Av name={who} className="av-sm" src={face} />
          </Link>
        </header>

        <div className="mbody">{children}</div>
      </div>

      {user ? <MessageAlerts memberId={user.id} /> : null}

      {kind === "member" ? (
        <Link className="m-fab" href="/village/new" aria-label="Post an Ask or Offer">
          <Ic name="plus" />
        </Link>
      ) : null}
    </div>
  );
}

// pagehead
export function PageHead({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="pagehead">
      <div>
        <h1>{title}</h1>
        {sub ? <p>{sub}</p> : null}
      </div>
      {actions ? <div className="row" style={{ flexWrap: "wrap" }}>{actions}</div> : null}
    </div>
  );
}