import { WorkspaceShell } from "@/components/workspace-shell";
import { Empty } from "@/components/empty";
import Link from "next/link";
import { KindMark } from "@/components/tile";

// A mark for each kind of notification, so the list reads at a glance.
const NOTE_LOOK: Record<string, { icon: string; tone: "blue" | "sun" | "pink" | "mint" | "ink" }> = {
  message: { icon: "chat", tone: "blue" },
  reply: { icon: "chat", tone: "blue" },
  announcement: { icon: "bell", tone: "sun" },
  membership: { icon: "star", tone: "mint" },
  event: { icon: "cal", tone: "pink" },
  application: { icon: "inbox", tone: "ink" },
  default: { icon: "bell", tone: "ink" },
};
import { createClient } from "@/lib/supabase/server";
import { requireMember, timeAgo } from "@/lib/member";

export const metadata = { title: "Notifications, ExpatPreneurs Global" };

export default async function NotificationsPage() {
  const member = await requireMember("/notifications");
  const supabase = await createClient();

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, kind, title, body, link, read_at, created_at")
    .eq("profile_id", member.id)
    .order("created_at", { ascending: false })
    .limit(50);

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", member.id)
    .is("read_at", null);

  return (
    <WorkspaceShell kind="member" nav="/notifications">
        <section className="sec">
          <h1>Notifications</h1>
          <p className="lead">
            Replies, messages, requests and what your Village is doing.
          </p>
        </section>

        <section className="sec">
          {(notifications ?? []).length === 0 ? (
            <Empty line="Nothing yet." />
          ) : (
            <div className="divide">
              {(notifications ?? []).map((item) => {
                const look = NOTE_LOOK[item.kind as string] ?? NOTE_LOOK.default;
                const inner = (
                  <div className="note-row">
                    <KindMark icon={look.icon} tone={look.tone} />
                    <div style={{ minWidth: 0 }}>
                    <b>{item.title}</b>
                    {item.body ? (
                      <div className="muted small">{item.body}</div>
                    ) : null}
                    <div className="muted small">{timeAgo(item.created_at)}</div>
                    </div>
                  </div>
                );
                return item.link ? (
                  <Link className="li linkrow" key={item.id} href={item.link}>
                    {inner}
                    {!item.read_at ? (
                      <div className="rowmeta">
                        <span className="chip chip-blue">New</span>
                      </div>
                    ) : null}
                  </Link>
                ) : (
                  <div className="li linkrow" key={item.id}>
                    {inner}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </WorkspaceShell>
  );
}