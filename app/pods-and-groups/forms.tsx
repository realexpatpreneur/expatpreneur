"use client";

import { useActionState, useState } from "react";
import { decideRequest, removeMember, joinMine, saveSettings, type PgState } from "./actions";

// Accept or decline one request, with an optional line back.
export function Decide({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState<PgState, FormData>(decideRequest, {});
  const [reply, setReply] = useState(false);

  if (state.done === "accepted") return <span className="pgx-done ok">Accepted. They have been told.</span>;
  if (state.done === "declined") return <span className="pgx-done">Declined. They have been told.</span>;

  return (
    <form action={action} className="pgx-decide">
      <input type="hidden" name="request_id" value={requestId} />
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {reply ? (
        <textarea name="answer" rows={2} maxLength={600} placeholder="A line back, which they will see (optional)" />
      ) : null}
      <div className="pgx-decide-b">
        {!reply ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReply(true)}>
            Add a line
          </button>
        ) : null}
        <button className="btn btn-ghost btn-sm" type="submit" name="decision" value="decline" disabled={pending}>
          Decline
        </button>
        <button className="btn btn-primary btn-sm" type="submit" name="decision" value="accept" disabled={pending}>
          {pending ? "Saving" : "Accept"}
        </button>
      </div>
    </form>
  );
}

export function Remove({ kind, thingId, profileId, name }: { kind: string; thingId: string; profileId: string; name: string }) {
  const [state, action, pending] = useActionState<PgState, FormData>(removeMember, {});
  const [sure, setSure] = useState(false);
  if (state.done) return <span className="pgx-done">Taken out</span>;
  return (
    <form action={action} className="pgx-remove">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="thing_id" value={thingId} />
      <input type="hidden" name="profile_id" value={profileId} />
      {state.error ? <small className="pgx-err">{state.error}</small> : null}
      {sure ? (
        <>
          <span className="pgx-sure">Take {name.split(" ")[0]} out?</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSure(false)}>
            Keep
          </button>
          <button className="btn btn-danger btn-sm" type="submit" disabled={pending}>
            {pending ? "Removing" : "Take out"}
          </button>
        </>
      ) : (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSure(true)}>
          Remove
        </button>
      )}
    </form>
  );
}

export function JoinMine({ kind, thingId }: { kind: string; thingId: string }) {
  const [state, action, pending] = useActionState<PgState, FormData>(joinMine, {});
  if (state.done) return <span className="pgx-done ok">You are in it now.</span>;
  return (
    <form action={action} className="pgx-joinme">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="thing_id" value={thingId} />
      <span>You lead it but are not in it yourself.</span>
      <button className="btn btn-ghost btn-sm" type="submit" disabled={pending}>
        {pending ? "Adding" : "Add myself"}
      </button>
      {state.error ? <small className="pgx-err">{state.error}</small> : null}
    </form>
  );
}

export function Settings({
  kind,
  thingId,
  about,
  status,
  cadence,
  capacity,
  endsOn,
  whatsapp,
  inIt,
}: {
  kind: "pod" | "group";
  thingId: string;
  about: string | null;
  status: string;
  cadence: string | null;
  capacity: number | null;
  endsOn: string | null;
  whatsapp: string | null;
  inIt: number;
}) {
  const [state, action, pending] = useActionState<PgState, FormData>(saveSettings, {});
  return (
    <form action={action} className="pgx-form">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="thing_id" value={thingId} />
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}
      <label className="field">
        <span>{kind === "pod" ? "What it is for" : "What it is about"}</span>
        <textarea name="about" rows={3} defaultValue={about ?? ""} />
      </label>
      {kind === "pod" ? (
        <div className="g3">
          <label className="field">
            <span>How often it meets</span>
            <select name="cadence" defaultValue={cadence ?? "monthly"}>
              <option value="weekly">Weekly</option>
              <option value="fortnightly">Fortnightly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
          <label className="field">
            <span>Places</span>
            <input name="capacity" type="number" min={Math.max(3, inIt)} max={12} defaultValue={capacity ?? 8} />
            <span className="hint">Between three and twelve.</span>
          </label>
          <label className="field">
            <span>Ends on</span>
            <input name="ends_on" type="date" defaultValue={endsOn ?? ""} />
          </label>
        </div>
      ) : null}
      <div className="g2">
        <label className="field">
          <span>WhatsApp group link</span>
          <input name="whatsapp_url" defaultValue={whatsapp ?? ""} placeholder="https://chat.whatsapp.com/..." />
          <span className="hint">Shown only to the people in it.</span>
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={status}>
            <option value="forming">Forming</option>
            <option value="open">Open, taking requests</option>
            {kind === "pod" ? <option value="full">Full</option> : null}
            <option value="paused">Paused, no new requests</option>
            <option value="closed">Closed</option>
          </select>
        </label>
      </div>
      <div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Saving" : "Save"}
        </button>
      </div>
    </form>
  );
}
