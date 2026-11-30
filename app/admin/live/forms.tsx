"use client";

import { useActionState } from "react";
import { saveSession, addSessionHost, type SessionFormState } from "./actions";
import { Combo } from "@/components/combo";
import { TIMEZONES } from "@/lib/lists/timezones";
import { StagedForm, Choice, Toggle } from "@/components/staged-form";

type Option = { value: string; label: string };

export function SessionForm({
  audiences,
  events,
}: {
  audiences: Option[];
  events: Option[];
}) {
  const [state, action, pending] = useActionState<SessionFormState, FormData>(
    saveSession,
    {}
  );

  return (
    <StagedForm
      action={action}
      error={state.error}
      pending={pending}
      submit="Schedule the session"
      label="Session details"
      steps={[
        {
          key: "session",
          label: "The session",
          body: (
            <>
              <label className="field">
                <span>Title</span>
                <input name="title" required placeholder="Founders roundtable, live" />
              </label>
              <label className="field">
                <span>What it is for</span>
                <textarea name="purpose" rows={3} />
              </label>
              <div className="evf-row three">
                <label className="field">
                  <span>Date</span>
                  <input name="date" type="date" required />
                </label>
                <label className="field">
                  <span>Start time</span>
                  <input name="time" type="time" required />
                </label>
                <label className="field">
                  <span>End time</span>
                  <input name="end_time" type="time" />
                </label>
              </div>
              <div className="evf-row">
                <Combo name="timezone" label="Time zone" options={TIMEZONES} value="Asia/Dubai" />
                {events.length ? (
                  <label className="field">
                    <span>Part of an event</span>
                    <select name="event_id" defaultValue="">
                      <option value="">On its own</option>
                      {events.map((event) => (
                        <option key={event.value} value={event.value}>
                          {event.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
            </>
          ),
        },
        {
          key: "who",
          label: "Who can come in",
          body: (
            <>
              <div className="evf-opts">
                <Choice
                  name="visibility"
                  value="private"
                  label="Members only"
                  note="Only the members you choose below."
                  defaultChecked
                />
                <Choice
                  name="visibility"
                  value="public"
                  label="Public"
                  note="Anyone with the link, member or not."
                />
              </div>
              <div className="evf-row">
                <label className="field">
                  <span>Which members</span>
                  <select name="audience" defaultValue={audiences[0]?.value}>
                    {audiences.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Membership</span>
                  <select name="tier" defaultValue="all">
                    <option value="all">All members</option>
                    <option value="paid">Village Members only</option>
                  </select>
                </label>
              </div>
              <div className="evf-list">
                <Toggle
                  name="allow_guests"
                  label="Let people without an account in"
                  note="Only applies when the session is public."
                />
              </div>
            </>
          ),
        },
        {
          key: "room",
          label: "The room",
          title: "How the room runs",
          // Chat and "Hands and questions" were checkboxes here. Both wrote
          // their column and nothing ever read either: the room mounts
          // LiveKit's conference unconditionally, so chat is always on and
          // hand raising is whatever LiveKit gives.
          sub: "Chat and raised hands are always on in the room.",
          body: (
            <>
              <div className="evf-list">
                <Toggle
                  name="lobby"
                  label="Use a lobby"
                  note="A host lets people in one by one."
                  defaultChecked
                />
              </div>
              <div className="evf-row">
                <label className="field">
                  <span>Room size</span>
                  <input name="max_participants" type="number" min={2} defaultValue={100} />
                </label>
                <label className="field">
                  <span>Recording</span>
                  <select name="recording" defaultValue="off">
                    <option value="off">Do not record</option>
                    <option value="on_request">Record if the host starts it</option>
                    <option value="always">Record from the start</option>
                  </select>
                  <span className="hint">Everyone in the room is told when recording starts.</span>
                </label>
              </div>
            </>
          ),
        },
      ]}
    />
  );
}

export function AddHostForm({
  sessionId,
  people,
}: {
  sessionId: string;
  people: { id: string; full_name: string }[];
}) {
  const [state, action, pending] = useActionState<SessionFormState, FormData>(
    addSessionHost,
    {}
  );

  return (
    <form action={action} className="row">
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="session_id" value={sessionId} />
      <select name="profile_id" defaultValue={people[0]?.id}>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.full_name}
          </option>
        ))}
      </select>
      <select name="role" defaultValue="cohost">
        <option value="cohost">Co-host</option>
        <option value="host">Host</option>
        <option value="presenter">Presenter</option>
      </select>
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Adding" : "Add"}
      </button>
    </form>
  );
}