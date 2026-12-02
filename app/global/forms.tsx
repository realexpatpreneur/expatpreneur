"use client";

import { useActionState, useState } from "react";
import {
  saveVillage,
  assignRole,
  endRole,
  updateReport,
  updateCity,
  type GlobalState,
} from "./actions";
import { Combo } from "@/components/combo";
import { Uploader } from "@/components/uploader";
import { TIMEZONES } from "@/lib/lists/timezones";
import { CITIES } from "@/lib/lists/cities";
import { COUNTRIES } from "@/lib/lists/countries";

export function VillageForm({
  village,
}: {
  village?: {
    id: string;
    name: string;
    city: string;
    country: string;
    timezone: string;
    status: string;
    summary: string | null;
    cover_url?: string | null;
  };
}) {
  const [state, action, pending] = useActionState<GlobalState, FormData>(
    saveVillage,
    {}
  );

  return (
    <form action={action} className="panel">
      <h3>{village ? village.name : "Open a Village"}</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {village ? <input type="hidden" name="id" value={village.id} /> : null}

      <div className="g2" style={{ marginTop: 12 }}>
        <label className="field">
          <span>Name</span>
          <input name="name" required defaultValue={village?.name ?? ""} />
        </label>
        <Combo
          name="city"
          label="City"
          options={CITIES}
          value={village?.city ?? ""}
          allowNew
          required
        />
      </div>

      <div className="g2">
        <Combo
          name="country"
          label="Country"
          options={COUNTRIES}
          value={village?.country ?? ""}
          required
        />
        <Combo
          name="timezone"
          label="Time zone"
          options={TIMEZONES}
          value={village?.timezone ?? "UTC"}
        />
      </div>

      <label className="field">
        <span>Status</span>
        <select name="status" defaultValue={village?.status ?? "exploring"}>
          <option value="exploring">Being explored</option>
          <option value="launching">Launching</option>
          <option value="open">Open</option>
          <option value="paused">Paused</option>
          <option value="archived">Archived</option>
        </select>
      </label>

      <label className="field">
        <span>One line for the public site</span>
        <textarea name="summary" rows={2} defaultValue={village?.summary ?? ""} />
      </label>

      <Uploader
        name="cover_url"
        folder="villages"
        label="Cover image"
        hint="The Village page shows it, and so does the cover behind every member's profile in this Village. A photograph of the city or of the people beats a graphic."
        current={village?.cover_url}
      />

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

type Named = { id: string; name: string };

// A Pod Lead leads a Pod and an Industry Lead leads a Group, wherever
// their members live, so those two are given for the Pod or Group, not
// for a Village.
function WhereField({
  role,
  villages,
  pods,
  groups,
  circles = [],
  homeVillageId,
}: {
  role: string;
  villages: Named[];
  pods: Named[];
  groups: Named[];
  circles?: (Named & { village_id: string })[];
  homeVillageId?: string | null;
}) {
  if (role === "global_admin" || role === "tester") return null;
  // A Circle Host hosts one Circle, chosen here, grouped by Village.
  if (role === "circle_host") {
    const inVillages = villages.filter((v) => circles.some((c) => c.village_id === v.id));
    const first = circles.find((c) => c.village_id === homeVillageId)?.id ?? circles[0]?.id;
    return (
      <label className="field">
        <span>Circle</span>
        {circles.length ? (
          <select name="thing_id" key={role} defaultValue={first}>
            {inVillages.map((v) => (
              <optgroup key={v.id} label={`${v.name} Village`}>
                {circles
                  .filter((c) => c.village_id === v.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        ) : (
          <span className="hint">There are no Circles yet. A Local Admin creates them under Circles.</span>
        )}
      </label>
    );
  }
  if (role === "pod_lead" || role === "industry_lead") {
    const list = role === "pod_lead" ? pods : groups;
    return (
      <label className="field">
        <span>{role === "pod_lead" ? "Pod" : "Industry Group"}</span>
        {list.length ? (
          <select name="thing_id" key={role} defaultValue={list[0]?.id}>
            {list.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="hint">
            {role === "pod_lead" ? "There are no Pods yet." : "There are no Industry Groups yet."} Make one under Groups and Pods first.
          </span>
        )}
      </label>
    );
  }
  return (
    <label className="field">
      <span>Village</span>
      <select name="scope_id" defaultValue={homeVillageId ?? villages[0]?.id}>
        {villages.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function RoleForm({
  people,
  villages,
  pods = [],
  groups = [],
  circles = [],
}: {
  people: { id: string; full_name: string }[];
  villages: { id: string; name: string }[];
  pods?: Named[];
  groups?: Named[];
  circles?: (Named & { village_id: string })[];
}) {
  const [state, action, pending] = useActionState<GlobalState, FormData>(
    assignRole,
    {}
  );
  const [role, setRole] = useState("local_admin");

  return (
    <form action={action} className="panel">
      <h3>Give someone a role</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}

      <label className="field" style={{ marginTop: 12 }}>
        <span>Member</span>
        <select name="profile_id" defaultValue={people[0]?.id}>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.full_name}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Role</span>
        <select name="role" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="local_admin">Local Admin</option>
          <option value="circle_host">Circle Host</option>
          <option value="industry_lead">Industry Lead</option>
          <option value="pod_lead">Pod Lead</option>
          <option value="educator">Educator</option>
          <option value="tester">Tester</option>
          <option value="global_admin">Global Admin</option>
        </select>
      </label>

      <WhereField role={role} villages={villages} pods={pods} groups={groups} circles={circles} />

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Give the role"}
      </button>
    </form>
  );
}

export function EndRole({ roleId }: { roleId: string }) {
  const [state, action, pending] = useActionState<GlobalState, FormData>(endRole, {});

  return (
    <form action={action} className="endrole">
      <input type="hidden" name="role_id" value={roleId} />
      <button className="btn btn-ghost btn-sm" type="submit" disabled={pending}>
        {pending ? "Ending" : "End"}
      </button>
      {state.error ? <small className="endrole-err">{state.error}</small> : null}
    </form>
  );
}

const ROLE_CHOICES: [string, string, string][] = [
  ["educator", "Educator", "Writes and sells courses, once each is approved."],
  ["tester", "Tester", "Takes test tasks at /testing and reports what they find."],
  ["local_admin", "Local Admin", "Runs a Village: members, events, Circles."],
  ["circle_host", "Circle Host", "Looks after one Circle and gets Leader tools for it. Replaces the Circle's current host."],
  ["industry_lead", "Industry Lead", "Leads an Industry Group across every Village and accepts who joins it. Replaces the Group's current lead."],
  ["pod_lead", "Pod Lead", "Leads a Pod across every Village and accepts who joins it. Replaces the Pod's current lead."],
  ["global_admin", "Global Admin", "Everything, in every Village."],
];

// Giving one member a role, from their own page.
export function MemberRoleForm({
  profileId,
  villages,
  pods = [],
  groups = [],
  circles = [],
  homeVillageId,
  held,
}: {
  profileId: string;
  villages: { id: string; name: string }[];
  pods?: Named[];
  groups?: Named[];
  circles?: (Named & { village_id: string })[];
  homeVillageId: string | null;
  held: string[];
}) {
  const [state, action, pending] = useActionState<GlobalState, FormData>(assignRole, {});
  const first = ROLE_CHOICES.find(([r]) => !held.includes(r))?.[0] ?? "educator";
  const [role, setRole] = useState(first);
  const note = ROLE_CHOICES.find(([r]) => r === role)?.[2];

  return (
    <form action={action} className="am-give">
      <b>Give a role</b>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Given. It shows above.</div> : null}
      <input type="hidden" name="profile_id" value={profileId} />
      <div className="am-give-row">
        <label className="field">
          <span>Role</span>
          <select name="role" value={role} onChange={(e) => setRole(e.target.value)}>
            {ROLE_CHOICES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
                {held.includes(value) ? " (held)" : ""}
              </option>
            ))}
          </select>
        </label>
        <WhereField role={role} villages={villages} pods={pods} groups={groups} circles={circles} homeVillageId={homeVillageId} />
      </div>
      {note ? <p className="am-give-note">{note}</p> : null}
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Giving" : "Give the role"}
      </button>
    </form>
  );
}

export function ReportForm({
  reportId,
  status,
  note,
}: {
  reportId: string;
  status: string;
  note: string | null;
}) {
  const [state, action, pending] = useActionState<GlobalState, FormData>(
    updateReport,
    {}
  );

  return (
    <form action={action}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="report_id" value={reportId} />
      <div className="g2">
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={status}>
            <option value="new">New</option>
            <option value="in_progress">Being handled</option>
            <option value="escalated">Escalated</option>
            <option value="closed">Closed</option>
          </select>
        </label>
        <label className="field">
          <span>What was done</span>
          <input name="note" defaultValue={note ?? ""} />
        </label>
      </div>
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

export function CityForm({
  cityId,
  status,
  note,
}: {
  cityId: string;
  status: string;
  note: string | null;
}) {
  const [, action, pending] = useActionState<GlobalState, FormData>(
    updateCity,
    {}
  );

  return (
    <form action={action}>
      <input type="hidden" name="city_id" value={cityId} />
      <div className="g2">
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={status}>
            <option value="watching">Watching</option>
            <option value="exploring">Exploring</option>
            <option value="not_now">Not now</option>
          </select>
        </label>
        <label className="field">
          <span>Note</span>
          <input name="note" defaultValue={note ?? ""} />
        </label>
      </div>
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}