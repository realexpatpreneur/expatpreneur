"use client";

import { useActionState } from "react";
import { suggestResource, type SuggestState } from "./actions";

export function SuggestResourceForm() {
  const [state, action, pending] = useActionState<SuggestState, FormData>(suggestResource, {});

  if (state.done) {
    return (
      <div className="flag ok" style={{ margin: 0 }}>
        Sent. Your Local Admins will look at it, and it appears here once they add it.
      </div>
    );
  }

  return (
    <form action={action} className="panel">
      <h3>Suggest a resource</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <label className="field">
        <span>Title</span>
        <input name="title" placeholder="Banks that open accounts for founders" required />
      </label>
      <label className="field">
        <span>What is it</span>
        <select name="kind" defaultValue="guide">
          <option value="guide">A guide</option>
          <option value="template">A template</option>
          <option value="recording">A recording</option>
        </select>
      </label>
      <label className="field">
        <span>What it helps with</span>
        <textarea name="description" rows={3} placeholder="One or two lines" />
      </label>
      <label className="field">
        <span>Link</span>
        <input name="url" type="url" placeholder="https://" />
      </label>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Sending" : "Send to your Local Admins"}
      </button>
    </form>
  );
}
