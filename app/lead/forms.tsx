"use client";

import { useActionState } from "react";
import { openRoomForMine, type LeadState } from "./actions";
import { Combo } from "@/components/combo";
import { TIMEZONES } from "@/lib/lists/timezones";

export function OpenRoomForm({
  things,
  back,
}: {
  things: { value: string; label: string }[];
  // Where to go once it is scheduled, when it is not Leader tools.
  back?: string;
}) {
  const [state, action, pending] = useActionState<LeadState, FormData>(
    openRoomForMine,
    {}
  );

  return (
    <form action={action} className="panel">
      <h3>Open a room</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {back ? <input type="hidden" name="back" value={back} /> : null}

      <label className="field" style={{ marginTop: 12 }}>
        <span>For</span>
        <select name="thing" defaultValue={things[0]?.value}>
          {things.map((thing) => (
            <option key={thing.value} value={thing.value}>
              {thing.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Title</span>
        <input name="title" required placeholder="Monthly catch up" />
      </label>

      <div className="g2">
        <label className="field">
          <span>Date</span>
          <input name="date" type="date" required />
        </label>
        <label className="field">
          <span>Time</span>
          <input name="time" type="time" required />
        </label>
      </div>

      <Combo
        name="timezone"
        label="Time zone"
        options={TIMEZONES}
        value="Asia/Dubai"
      />

      <label className="field">
        <span>What it is for</span>
        <textarea name="purpose" rows={2} />
      </label>

      <label className="check">
        <input type="checkbox" name="lobby" defaultChecked />
        <span>
          <b>Use a lobby</b>
          <small>You let people in one by one.</small>
        </span>
      </label>

      <div className="g2">
        <label className="field">
          <span>Room size</span>
          <input name="max_participants" type="number" min={2} defaultValue={50} />
        </label>
        <label className="field">
          <span>Recording</span>
          <select name="recording" defaultValue="off">
            <option value="off">Do not record</option>
            <option value="on_request">Record if I start it</option>
          </select>
        </label>
      </div>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Opening" : "Schedule it"}
      </button>
    </form>
  );
}
