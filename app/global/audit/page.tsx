import Link from "next/link";
import { SearchField } from "@/components/search-field";
import { createClient } from "@/lib/supabase/server";
import { requireGlobal } from "@/lib/access";
import { timeAgo } from "@/lib/member";
import { Crumbs } from "@/components/crumbs";
import { Empty } from "@/components/empty";

export const metadata = { title: "The record, the Global team" };

// Plain words for what the log stores as machine names.
const plain: Record<string, string> = {
  "application.approved": "approved a request to join",
  "application.declined": "declined a request to join",
  "application.waitlisted": "put a request on the waiting list",
  "member.updated": "changed a membership",
  "member.left": "left the community",
  "member.transferred": "moved a member to another Village",
  "member.signed_in_as": "signed in as a member",
  "member.signed_in_as_ended": "went back to their own account after signing in as a member",
  "role.given": "gave a role",
  "test_task.created": "wrote a test task",
  "test_task.changed": "changed a test task",
  "test_run.accepted": "accepted a test report",
  "test_run.needs_more": "asked for more on a test report",
  "role.ended": "ended a role",
  "report.handled": "handled a report",
  "event.cancelled": "called off an event",
  "session.cancelled": "called off a live room",
  "pod.approved": "approved a Pod",
  "article.written": "wrote a piece",
  "article.updated": "changed a piece",
  "course.approved": "approved a course",
  "course.refused": "refused a course",
  "course.pending": "sent a course back",
};

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; entity?: string }>;
}) {
  const { q = "", entity = "" } = await searchParams;
  await requireGlobal();
  const supabase = await createClient();

  let query = supabase
    .from("audit_log")
    .select("id, actor_id, action, entity, entity_id, meta, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (entity) query = query.eq("entity", entity);
  if (q) query = query.ilike("action", `%${q}%`);

  const { data: entries } = await query;

  const ids = [
    ...new Set(
      [
        ...(entries ?? []).map((e) => e.actor_id),
        ...(entries ?? []).map((e) => (e.entity === "profile" ? e.entity_id : null)),
      ].filter(Boolean) as string[]
    ),
  ];

  const { data: people } = ids.length
    ? await supabase.from("member_records").select("id, full_name").in("id", ids)
    : { data: [] };

  const nameOf = (id: string | null) =>
    people?.find((p) => p.id === id)?.full_name ?? "Somebody";

  const entities = ["profile", "event", "report", "live_session", "pod", "course", "article"];

  return (
    <main className="wrap">
        <section className="sec">
          <Crumbs trail={[["The Global team", "/global"], ["The record"]]} />
          <h1>Audit log</h1>
          <p className="lead">
            Who decided what, and when.
          </p>

          <SearchField action="/global/audit" value={q} placeholder="approved, role, cancelled" keep={{ entity }} />

          <div className="tabs">
            <Link className={`chip ${entity ? "" : "chip-mint"}`} href="/global/audit">
              Everything
            </Link>
            {entities.map((kind) => (
              <Link
                className={`chip ${entity === kind ? "chip-mint" : ""}`}
                href={`/global/audit?entity=${kind}`}
                key={kind}
              >
                {entityWord(kind)}
              </Link>
            ))}
          </div>
        </section>

        <section className="sec">
          {(entries ?? []).length === 0 ? (
            <Empty line="No action matching that has been recorded." tight />
          ) : (
            <div className="divide">
              {(entries ?? []).map((entry) => (
                <div className="li linkrow" key={entry.id}>
                  <div>
                    <b>
                      {nameOf(entry.actor_id)}{" "}
                      {plain[entry.action] ?? entry.action}
                      {entry.entity === "profile" && entry.entity_id !== entry.actor_id
                        ? `: ${nameOf(entry.entity_id)}`
                        : ""}
                    </b>
                    <div className="muted small">
                      {new Date(entry.created_at).toLocaleString("en-GB")},{" "}
                      {timeAgo(entry.created_at)}
                      {metaLine(entry.meta as Record<string, unknown> | null)}
                    </div>
                  </div>
                  <div className="rowmeta">
                    <span className="chip">{entityWord(entry.entity)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="panel panel-wash" style={{ marginTop: 20 }}>
            <h3>What is not here</h3>
            <p className="muted small" style={{ marginTop: 8 }}>
              Decisions only. What members read or open is never logged.
            </p>
          </div>
        </section>
    </main>
  );
}

// What each kind of record is called, in the words the rest of the app uses.
const ENTITY: Record<string, string> = {
  profile: "Members",
  test_task: "Testing",
  test_run: "Testing",
  event: "Events",
  report: "Reports",
  live_session: "Live rooms",
  pod: "Pods",
  course: "Courses",
  article: "Articles",
  applications: "Invitation requests",
  application: "Invitation requests",
  village: "Villages",
  circle: "Circles",
  business: "Businesses",
  media_item: "Watch and Listen",
};
function entityWord(kind: string) {
  return ENTITY[kind] ?? kind.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

// The details of an entry, without the database's ids and in plain words.
function metaLine(meta: Record<string, unknown> | null) {
  if (!meta) return "";
  const looksLikeId = (v: unknown) => typeof v === "string" && /^[0-9a-f-]{32,36}$/i.test(v);
  const parts = Object.entries(meta)
    .filter(([k, v]) => v !== null && v !== "" && !k.endsWith("_id") && !looksLikeId(v))
    .map(([k, v]) => {
      const key = k.replace(/_/g, " ");
      const value =
        v === true ? "yes" : v === false ? "no" : String(v).replace(/_/g, " ");
      return `${key}: ${value}`;
    });
  return parts.length ? `. ${parts.join(", ")}` : "";
}
