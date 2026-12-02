"use client";

import { useActionState, useState } from "react";
import { askToJoin, withdrawRequest, leave, type JoinState } from "./actions";

// Joining a Pod or an Industry Group: ask, wait for the lead, and leave
// when it is time. The same for both, since both now work the same way.
export function JoinBox({
  kind,
  thingId,
  slug,
  joined,
  waiting,
  declined,
  full,
  closed,
  isLead,
  paid,
}: {
  kind: "pod" | "group";
  thingId: string;
  slug: string;
  joined: boolean;
  // The member's own request, if one is waiting.
  waiting: { id: string; at: string } | null;
  // The answer on a request the lead declined, if that is the latest.
  declined: string | null;
  full?: boolean;
  closed?: boolean;
  isLead: boolean;
  paid: boolean;
}) {
  const word = kind === "pod" ? "Pod" : "Group";
  const [askState, ask, asking] = useActionState<JoinState, FormData>(askToJoin, {});
  const [wState, withdraw, withdrawing] = useActionState<JoinState, FormData>(withdrawRequest, {});
  const [lState, out, leaving] = useActionState<JoinState, FormData>(leave, {});
  const [open, setOpen] = useState(false);

  const hidden = (
    <>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="thing_id" value={thingId} />
      <input type="hidden" name="slug" value={slug} />
    </>
  );

  if (isLead) {
    return (
      <a className="btn btn-primary" href={`/pods-and-groups/${kind}/${thingId}`}>
        You lead this {word}. Manage it
      </a>
    );
  }
  if (lState.done === "left") return <div className="flag hold">You have left the {word}.</div>;
  if (askState.done === "asked")
    return <div className="flag ok">Asked. The lead has been told and will answer; you will get a notification.</div>;

  if (joined) {
    return (
      <form action={out} className="jb">
        {hidden}
        <button className="btn btn-ghost" type="submit" disabled={leaving}>
          {leaving ? "Leaving" : `Leave the ${word}`}
        </button>
      </form>
    );
  }

  if (waiting && wState.done !== "withdrawn") {
    return (
      <form action={withdraw} className="jb jb-wait">
        {hidden}
        <input type="hidden" name="request_id" value={waiting.id} />
        <span className="jb-dot" aria-hidden="true" />
        <span className="jb-t">
          <b>You asked to join</b>
          <small>The lead will accept or decline. You will get a notification.</small>
        </span>
        <button className="btn btn-ghost btn-sm" type="submit" disabled={withdrawing}>
          {withdrawing ? "Withdrawing" : "Withdraw"}
        </button>
      </form>
    );
  }

  if (!paid) {
    return <div className="flag hold">Joining a {word} is part of Village Membership.</div>;
  }
  if (closed) return <div className="flag hold">This {word} is not taking anybody at the moment.</div>;
  if (full) {
    return (
      <div className="panel panel-wash">
        <h3>This Pod is full</h3>
        <p className="muted small" style={{ marginTop: 8 }}>
          Pods stay small on purpose. Propose one of your own, or ask again when a place opens.
        </p>
      </div>
    );
  }

  return (
    <form action={ask} className="jb jb-ask">
      {hidden}
      {askState.error ? <div className="flag hold">{askState.error}</div> : null}
      {declined && !open ? (
        <p className="muted small">
          The lead declined your last request{declined !== "-" ? `: “${declined}”` : "."} You can ask again.
        </p>
      ) : null}
      {open ? (
        <label className="field">
          <span>A line for the lead (optional)</span>
          <textarea name="note" rows={3} maxLength={600} placeholder={kind === "pod" ? "What you are working on, and why this Pod" : "What you do in this trade"} />
        </label>
      ) : null}
      <div className="jb-row">
        {open ? (
          <button className="btn btn-primary" type="submit" disabled={asking}>
            {asking ? "Sending" : "Send the request"}
          </button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={() => setOpen(true)}>
            Ask to join
          </button>
        )}
        {open ? (
          <button className="btn btn-ghost" type="button" onClick={() => setOpen(false)}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
