"use client";

import { useActionState } from "react";
import { signInAs, type SignInAsState } from "./actions";

export function SignInAsForm({ memberId, firstName }: { memberId: string; firstName: string }) {
  const [state, action, pending] = useActionState<SignInAsState, FormData>(signInAs, {});
  return (
    <form action={action} className="stackform">
      <input type="hidden" name="member_id" value={memberId} />
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <label className="field">
        <span>Why you are signing in as {firstName}</span>
        <textarea
          name="reason"
          rows={3}
          required
          minLength={10}
          maxLength={500}
          placeholder="They cannot see their Circle on the home page, and asked us to look."
        />
        <span className="hint">This goes in the audit log, with your name and the time.</span>
      </label>
      <div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Signing in" : `Sign in as ${firstName}`}
        </button>
      </div>
    </form>
  );
}
