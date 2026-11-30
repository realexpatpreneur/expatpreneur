import { WorkspaceShell } from "@/components/workspace-shell";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/member";
import { loadInbox } from "@/lib/messages";
import { Ic } from "@/components/icon";
import { Inbox } from "./inbox";

export const metadata = { title: "Messages, ExpatPreneurs Global" };

export default async function MessagesPage() {
  const member = await requireMember("/messages");
  const supabase = await createClient();
  const { threads, requests } = await loadInbox(supabase, member.id);

  return (
    <WorkspaceShell kind="member" nav="/messages">
      <div className="cx-app cx-at-list">
        <Inbox threads={threads} requests={requests} />
        <section className="cx-pane cx-pane-idle">
          <span className="cx-idle-mark">
            <Ic name="chat" />
          </span>
          <h2>Pick a conversation</h2>
          <p>
            Inside a Village, members write to each other directly. Across
            Villages, the person decides first, and Village Membership is what
            allows the request.
          </p>
        </section>
      </div>
    </WorkspaceShell>
  );
}
