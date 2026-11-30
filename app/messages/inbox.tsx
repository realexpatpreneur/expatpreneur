import Link from "next/link";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";
import { timeAgo } from "@/lib/member";
import type { InboxRequest, InboxThread } from "@/lib/messages";
import { ConnectionDecision } from "./forms";
import { AlertsSwitch } from "@/components/message-alerts";

// The left side of Messages: who is waiting on you, then every
// conversation, newest first.
export function Inbox({
  threads,
  requests,
  active,
}: {
  threads: InboxThread[];
  requests: InboxRequest[];
  active?: string;
}) {
  const unread = threads.filter((t) => t.unread).length;
  return (
    <aside className="cx-list" aria-label="Conversations">
      <div className="cx-list-head">
        <h1>Messages</h1>
        {unread ? <span className="cx-count">{unread} new</span> : null}
      </div>

      <AlertsSwitch compact />

      {requests.length ? (
        <div className="cx-reqs">
          <small className="cx-label">Asking to connect</small>
          {requests.map((r) => (
            <div className="cx-req" key={r.id}>
              <div className="cx-req-top">
                <Av name={r.name} src={r.avatar} />
                <b>{r.name}</b>
              </div>
              {r.reason ? <p>{r.reason}</p> : null}
              <ConnectionDecision requestId={r.id} />
            </div>
          ))}
        </div>
      ) : null}

      {threads.length === 0 ? (
        <div className="cx-list-empty">
          <Ic name="chat" />
          <p>No conversations yet. Start one from someone&apos;s profile in the Directory.</p>
          <Link className="btn btn-ghost btn-sm" href="/directory">
            Open the Directory
          </Link>
        </div>
      ) : (
        <nav className="cx-threads">
          {threads.map((t) => (
            <Link
              key={t.id}
              href={`/messages/${t.id}`}
              className={`cx-thread ${t.id === active ? "on" : ""} ${t.unread ? "unread" : ""}`}
              aria-current={t.id === active ? "page" : undefined}
            >
              <Av name={t.name} src={t.avatar} />
              <span className="cx-thread-t">
                <span className="cx-thread-top">
                  <b>{t.name}</b>
                  <small>{timeAgo(t.created_at)}</small>
                </span>
                <span className="cx-thread-line">
                  {t.mine ? "You: " : ""}
                  {t.body}
                </span>
              </span>
              {t.unread ? <i className="cx-dot" aria-label="Unread" /> : null}
            </Link>
          ))}
        </nav>
      )}
    </aside>
  );
}
