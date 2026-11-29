"use client";

import { useActionState } from "react";
import {
  registerForEvent,
  cancelRegistration,
  registerAsGuest,
  type RegisterState,
} from "./actions";

export function RegisterForm({
  eventId,
  slug,
  isVisitor,
  label,
  waitingList = false,
}: {
  eventId: string;
  slug: string;
  // Kept so callers need not change; the database decides approval now.
  requiresApproval?: boolean;
  isVisitor: boolean;
  label: string;
  waitingList?: boolean;
}) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(
    registerForEvent,
    {}
  );

  if (state.done === "confirmed") {
    return (
      <div className="flag ok">
        You are registered. Everything you need is on this page, and it is in
        your calendar once you add it.
      </div>
    );
  }
  if (state.done === "waiting") {
    return (
      <div className="flag ok">
        You are on the waiting list. If a place comes free it goes to whoever
        has waited longest, and you will hear straight away.
      </div>
    );
  }
  if (state.done === "pending") {
    return (
      <div className="flag ok">
        Your request is with the host, and they have been told. Their answer
        appears in your notifications.
      </div>
    );
  }

  return (
    <form action={action}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="is_visitor" value={isVisitor ? "1" : "0"} />
      <input type="hidden" name="waiting_list" value={waitingList ? "1" : "0"} />

      {isVisitor ? (
        <label className="field">
          <span>What brings you to this Village?</span>
          <input name="note" placeholder="Exploring the market, visiting family" />
          <span className="hint">
            The Local Admins see this and can introduce you to the right people.
          </span>
        </label>
      ) : null}

      <label className="field">
        <span>A note for the host <em className="opt">optional</em></span>
        <input name="dietary" placeholder="Dietary needs, accessibility, arriving late" />
      </label>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Registering" : label}
      </button>
    </form>
  );
}

export function CancelForm({
  eventId,
  slug,
  label = "Cancel my place",
}: {
  eventId: string;
  slug: string;
  label?: string;
}) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(
    cancelRegistration,
    {}
  );

  if (state.done === "cancelled") {
    return <div className="flag hold">Your place has been released.</div>;
  }

  return (
    <form action={action}>
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="slug" value={slug} />
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Cancelling" : label}
      </button>
    </form>
  );
}

export function GuestRegisterForm({
  eventId,
  slug,
  requiresApproval,
  priced,
}: {
  eventId: string;
  slug: string;
  requiresApproval?: boolean;
  priced?: boolean;
}) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(
    registerAsGuest,
    {}
  );

  if (state.done) {
    return (
      <div className="flag ok">
        {state.done === "waitlist"
          ? "The event is full, so you are on the waiting list. If a place comes free it is yours, and we will write."
          : state.done === "pending"
            ? "Thank you. The host confirms each place and will write to you."
            : "You are registered. Details are on their way by email."}
      </div>
    );
  }

  return (
    <form action={action} className="panel">
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="slug" value={slug} />

      <div className="formgrid">
        <label className="field">
          <span>Full name</span>
          <input name="guest_name" required autoComplete="name" />
        </label>
        <label className="field">
          <span>Email</span>
          <input name="guest_email" type="email" required autoComplete="email" />
        </label>
        <label className="field">
          <span>Company</span>
          <input name="guest_company" />
        </label>
        <label className="field">
          <span>City you live in</span>
          <input name="guest_city" />
        </label>
        <label className="field full">
          <span>What would you like to get from this event?</span>
          <textarea name="guest_hopes" rows={3} />
          <span className="hint">
            The host reads these, and it is how they introduce you to the
            right people on the night.
          </span>
        </label>
      </div>

      {priced ? (
        <div className="flag hold">
          This event has a guest price. Register here and the host confirms
          your place once payment is arranged with you.
        </div>
      ) : null}

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Registering" : requiresApproval ? "Ask for a place" : "Register"}
      </button>
    </form>
  );
}