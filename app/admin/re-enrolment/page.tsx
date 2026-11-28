import Link from "next/link";
import { siteUrl } from "@/lib/site";
import { PageTop } from "@/components/tile";
import { AddPanel } from "@/components/edit-row";
import { Ic } from "@/components/icon";
import { Av } from "@/components/bits";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { timeAgo } from "@/lib/member";
import { CopyLink } from "./copy-link";
import {
  ImportForm,
  RemindButton,
  DeadlineForm,
  CloseOutButton,
  ComplimentaryToggle,
} from "./forms";

export const metadata = { title: "Re-enrolment, Local Admin" };

const LABEL: Record<string, string> = {
  invited: "Waiting",
  reminded: "Reminded",
  re_enrolled: "Re-enrolled",
  declined: "Stepping away",
  removed: "To remove",
};

export default async function ReEnrolmentPage({
  searchParams,
}: {
  searchParams: Promise<{ village?: string; show?: string; q?: string }>;
}) {
  const { village: chosen = "", show = "all", q = "" } = await searchParams;
  const admin = await requireAdmin();
  const supabase = await createClient();

  // A Local Admin has one Village and lands on it. The Global team has
  // all of them, which is who does this at launch, so they choose.
  const { data: mine } = admin.villageIds.length
    ? await supabase
        .from("villages")
        .select("id, slug, name")
        .in("id", admin.villageIds)
        .order("name")
    : { data: [] };

  const villageId =
    (mine ?? []).find((v) => v.slug === chosen)?.id ??
    [...admin.villageIds].sort()[0] ??
    null;

  const [{ data: village }, { data: people }] = await Promise.all([
    villageId
      ? supabase
          .from("villages")
          .select("id, name")
          .eq("id", villageId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    villageId
      ? supabase
          .from("founding_invites")
          .select(
            "id, full_name, email, phone, status, last_contact, token, complimentary"
          )
          .eq("village_id", villageId)
          .order("full_name")
      : Promise.resolve({ data: [] }),
  ]);

  // reenrol_deadline is one of the working numbers 0076 took off the
  // villages table for everybody; village_settings serves them to the
  // admins of that Village.
  const { data: vs } = villageId
    ? await supabase
        .from("village_settings")
        .select("reenrol_deadline")
        .eq("id", villageId)
        .maybeSingle()
    : { data: null };

  const deadline = (vs?.reenrol_deadline as string | null) ?? null;

  const rows = people ?? [];
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  // Nobody was written to without an address, so the admin needs to know
  // which of them to reach another way.
  const noAddress = rows
    .filter((r) => !r.email && !["re_enrolled", "declined", "removed"].includes(r.status))
    .map((r) => r.full_name);
  const site = siteUrl;

  const filtered = rows.filter((r) => {
    if (show === "waiting" && !["invited", "reminded"].includes(r.status)) return false;
    if (show === "done" && r.status !== "re_enrolled") return false;
    if (show === "away" && !["declined", "removed"].includes(r.status)) return false;
    const term = q.trim().toLowerCase();
    if (term && ![r.full_name, r.email, r.phone].some((x) => (x ?? "").toLowerCase().includes(term))) return false;
    return true;
  });
  const done = count("re_enrolled");
  const waiting = count("invited") + count("reminded");
  const away = count("declined") + count("removed");
  const pct = rows.length ? Math.round((done / rows.length) * 100) : 0;
  const slug = (mine ?? []).find((v) => v.id === villageId)?.slug ?? "";
  const link = (next: Record<string, string>) => {
    const params = new URLSearchParams({ village: slug, show, q, ...next });
    for (const [k, v] of [...params.entries()]) if (!v || (k === "show" && v === "all")) params.delete(k);
    return `/admin/re-enrolment?${params.toString()}`;
  };
  const deadlineText = deadline
    ? new Date(deadline).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <>
      <PageTop
        title="Add people"
        lead={`Bring people into ${village?.name ?? "the Village"} by hand, for example from a WhatsApp group. Each gets their own link to confirm their details.`}
        action={
          rows.length && villageId ? (
            <AddPanel label="Add people">
              <ImportForm villageId={villageId} />
            </AddPanel>
          ) : null
        }
      />

      {(mine ?? []).length > 1 ? (
        <div className="ws-tools">
          <div className="filters">
            {(mine ?? []).map((v) => (
              <Link
                className={`fchip ${v.id === villageId ? "on" : ""}`}
                href={`/admin/re-enrolment?village=${v.slug}`}
                key={v.id}
              >
                {v.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {rows.length === 0 ? (
        villageId ? (
          <div className="import-hero">
            <div className="import-hero-t">
              <span className="tile-mark tile-mark-ic tone-ink">
                <Ic name="users" />
              </span>
              <h2>Start with a list</h2>
              <p>
                Paste the people you already know, one per line. Nobody is
                written to until you send their link.
              </p>
            </div>
            <ImportForm villageId={villageId} />
          </div>
        ) : null
      ) : (
        <>
          <div className="re-sum">
            <div className="re-sum-main">
              <div className="re-sum-figure">
                <b>{done}</b>
                <span>of {rows.length} have re-enrolled</span>
              </div>
              <div className="re-bar" aria-hidden="true">
                <i className="re-bar-done" style={{ width: `${pct}%` }} />
                <i
                  className="re-bar-away"
                  style={{ width: `${rows.length ? Math.round((away / rows.length) * 100) : 0}%` }}
                />
              </div>
              <div className="re-legend">
                <span className="ed-status on">{done} re-enrolled</span>
                <span className="ed-status re-wait">{waiting} waiting</span>
                <span className="ed-status off">{away} stepping away</span>
              </div>
            </div>
            <details className="re-deadline">
              <summary>
                <span>Deadline</span>
                <b>{deadlineText ?? "Not set"}</b>
                <em>Change</em>
              </summary>
              <div className="re-deadline-body">
                {villageId ? <DeadlineForm villageId={villageId} deadline={deadline} /> : null}
              </div>
            </details>
          </div>

          {noAddress.length ? (
            <div className="flag hold" style={{ margin: "0 0 16px" }}>
              {noAddress.length === 1
                ? "One person has no email address, "
                : `${noAddress.length} people have no email address, `}
              so send their link by WhatsApp: {noAddress.join(", ")}.
            </div>
          ) : null}

          <div className="ws-tools">
            <form className="searchrow">
              <label className="input">
                <Ic name="search" />
                <input name="q" defaultValue={q} placeholder="Name, email or phone" />
              </label>
              <input type="hidden" name="village" value={slug} />
              {show !== "all" ? <input type="hidden" name="show" value={show} /> : null}
            </form>
            <div className="filters">
              {(
                [
                  ["all", `Everyone ${rows.length}`],
                  ["waiting", `Waiting ${waiting}`],
                  ["done", `Re-enrolled ${done}`],
                  ["away", `Stepping away ${away}`],
                ] as [string, string][]
              ).map(([key, label]) => (
                <Link key={key} className={`fchip ${show === key ? "on" : ""}`} href={link({ show: key })}>
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="tiles-empty">
              <Ic name="search" />
              <div>Nobody matches that.</div>
            </div>
          ) : (
            <div className="re-list">
              {filtered.map((person) => (
                <div className="re-row" key={person.id}>
                  <div className="re-who">
                    <Av name={person.full_name} className="av-sm" />
                    <div style={{ minWidth: 0 }}>
                      <b>{person.full_name}</b>
                      <small>{person.email ?? person.phone ?? "No contact yet"}</small>
                    </div>
                  </div>
                  <div className="re-state">
                    <span
                      className={`ed-status ${
                        person.status === "re_enrolled"
                          ? "on"
                          : person.status === "declined" || person.status === "removed"
                            ? "off"
                            : "re-wait"
                      }`}
                    >
                      {LABEL[person.status] ?? person.status}
                    </span>
                    {person.complimentary ? <span className="re-comp">Complimentary</span> : null}
                  </div>
                  <div className="re-when">
                    {person.last_contact ? `Contacted ${timeAgo(person.last_contact)}` : "Not contacted"}
                  </div>
                  <div className="re-do">
                    {person.status === "re_enrolled" ? null : (
                      <>
                        <CopyLink href={`${site}/re-enrol/${person.token}`} bare />
                        <details className="re-more">
                          <summary aria-label="More">
                            <Ic name="more" />
                          </summary>
                          <div className="re-more-menu">
                            <RemindButton id={person.id} />
                            <ComplimentaryToggle id={person.id} on={Boolean(person.complimentary)} />
                          </div>
                        </details>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {villageId ? (
            <div className="re-close">
              <div>
                <b>After the deadline</b>
                <span>Anyone who did not re-enrol becomes a task to remove from WhatsApp. Nobody is removed automatically.</span>
              </div>
              <CloseOutButton villageId={villageId} />
            </div>
          ) : null}
        </>
      )}
    </>
  );
}