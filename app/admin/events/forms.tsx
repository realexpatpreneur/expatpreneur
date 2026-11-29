"use client";

import { useActionState, useRef, useState } from "react";
import {
  saveEvent,
  decideRegistration,
  checkInGuest,
  messageGuests,
  inviteToEvent,
  type EventFormState,
  type GuestTalkState,
} from "./actions";
import { Uploader } from "@/components/uploader";
import { Combo } from "@/components/combo";
import { utcToZoned } from "@/lib/events";
import { TIMEZONES } from "@/lib/lists/timezones";
import { platformOf } from "@/lib/meeting";

type Option = { value: string; label: string };

export function EventForm({
  audiences,
  villages = [],
  homeVillageId = null,
  event,
}: {
  audiences: Option[];
  // The Villages this admin can host in. The event belongs to the one
  // chosen, whoever it is open to.
  villages?: { id: string; name: string }[];
  homeVillageId?: string | null;
  event?: {
    village_id?: string | null;
    id: string;
    title: string;
    description: string | null;
    starts_at: string;
    ends_at?: string | null;
    timezone?: string | null;
    venue: string | null;
    capacity: number;
    visitor_places: number;
    price_cents: number;
    member_price_cents?: number | null;
    currency: string;
    visibility: string;
    audience: string;
    audience_id: string | null;
    tier: string;
    requires_approval: boolean;
    show_guest_list: boolean;
    reminders: Record<string, boolean>;
    cover_url?: string | null;
    address?: string | null;
    online_url?: string | null;
    release_hours?: number | null;
    status?: string;
    refund_policy?: string | null;
    is_online?: boolean;
  };
}) {
  const [state, action, pending] = useActionState<EventFormState, FormData>(
    saveEvent,
    {}
  );

  // Shown in the event's own time zone, the way it was typed, so saving
  // an edit does not move the event.
  const zone = event?.timezone ?? "Asia/Dubai";
  const start = event ? utcToZoned(event.starts_at, zone) : null;
  const dateValue = start ? start.date : "";
  const timeValue = start ? start.time : "";
  const endValue = event?.ends_at ? utcToZoned(event.ends_at, zone).time : "";
  const currentAudience = event
    ? event.audience === "circle"
      ? `circle:${event.audience_id}`
      : event.audience === "global"
        ? "global"
        : `village:${event.audience_id}`
    : audiences[0]?.value;

  const [repeat, setRepeat] = useState("none");

  // The form in steps. Every step stays in the page, only hidden, so what
  // was typed in one is kept while another is open and all of it is saved.
  const steps = [
    ["event", "The event"],
    ["where", "Where"],
    ["who", "Who"],
    ["tickets", "Tickets"],
    ["reminders", "Reminders"],
    ...(event ? [["status", "Status"]] : []),
  ] as const;
  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const last = step === steps.length - 1;
  const at = (key: string) => steps.findIndex(([k]) => k === key);

  const go = (i: number) => {
    setStep(i);
    const top = formRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  // The first field that still needs something, in a step or in the form.
  const firstGap = (root: ParentNode | null | undefined) =>
    root?.querySelector<HTMLInputElement>("input:invalid, select:invalid, textarea:invalid") ?? null;

  // Opens the step a field is on, then points at the field.
  const showGap = (field: HTMLInputElement) => {
    const key = field.closest<HTMLElement>("[data-step]")?.dataset.step ?? "";
    const i = at(key);
    if (i >= 0 && i !== step) setStep(i);
    requestAnimationFrame(() => {
      field.focus();
      field.reportValidity();
    });
  };

  const next = () => {
    const here = formRef.current?.querySelector(`[data-step="${steps[step][0]}"]`);
    const gap = firstGap(here);
    if (gap) return showGap(gap);
    go(step + 1);
  };

  return (
    <form
      action={action}
      className="evform"
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        const gap = firstGap(e.currentTarget);
        if (gap) {
          e.preventDefault();
          showGap(gap);
        }
      }}
    >
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {event ? <input type="hidden" name="id" value={event.id} /> : null}

      <div className="evf-tabs" role="tablist" aria-label="Event details">
        {steps.map(([key, label], i) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`evf-tab-${key}`}
            aria-selected={i === step}
            aria-controls={`evf-step-${key}`}
            className={`evf-tab${i === step ? " on" : ""}${i < step ? " past" : ""}`}
            onClick={() => go(i)}
          >
            <i>{i + 1}</i>
            {label}
          </button>
        ))}
      </div>

      <section className="evf-sec" {...stepProps("event", step !== at("event"))}>
        <h3 className="evf-title">The event</h3>
        <div className="evf-body">
          <label className="field">
            <span>Title</span>
            <input name="title" required defaultValue={event?.title ?? ""} />
          </label>
          <div className="evf-row three">
            <label className="field">
              <span>Date</span>
              <input name="date" type="date" required defaultValue={dateValue} />
            </label>
            <label className="field">
              <span>Start time</span>
              <input name="time" type="time" required defaultValue={timeValue} />
            </label>
            <label className="field">
              <span>End time</span>
              <input name="end_time" type="time" defaultValue={endValue} />
            </label>
          </div>
          <div className="evf-row">
            <Combo name="timezone" label="Time zone" options={TIMEZONES} value={zone} />
            {!event ? (
              <label className="field">
                <span>Repeats</span>
                <select name="repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
                  <option value="none">Does not repeat</option>
                  <option value="weekly">Every week</option>
                  <option value="fortnightly">Every two weeks</option>
                  <option value="monthly">Every month, same date</option>
                </select>
              </label>
            ) : null}
          </div>
          {!event && repeat !== "none" ? (
            <div className="evf-row">
              <label className="field">
                <span>Number of dates</span>
                <input name="repeat_times" type="number" min={2} max={12} defaultValue={4} />
                <span className="hint">Including the first. Up to 12.</span>
              </label>
              <p className="evf-aside">
                Each date gets its own page and guest list, and can be changed or called off on its own.
              </p>
            </div>
          ) : null}
          <Uploader
            name="cover_url"
            folder="events"
            label="Cover image"
            hint="Wide works best. A photograph of the last one beats a graphic."
            current={event?.cover_url}
          />
          <label className="field">
            <span>Description</span>
            <textarea name="description" rows={5} defaultValue={event?.description ?? ""} />
          </label>
        </div>
      </section>

      <section className="evf-sec" {...stepProps("where", step !== at("where"))}>
        <h3 className="evf-title">Where</h3>
        <div className="evf-body">
            <AttendFields
              initial={event ? (event.is_online ? (event.venue && event.venue.toLowerCase() !== "online" ? "hybrid" : "online") : "in_person") : "in_person"}
              venue={event?.venue && event.venue.toLowerCase() !== "online" ? event.venue : ""}
              address={event?.address ?? ""}
              link={event?.online_url ?? ""}
              releaseHours={event?.release_hours ?? 48}
            />
        </div>
      </section>

      <section className="evf-sec" {...stepProps("who", step !== at("who"))}>
        <h3 className="evf-title">Who can see it and register</h3>
        <div className="evf-body">
          <div className="evf-opts">
            <Choice
              name="visibility"
              value="public"
              label="Public"
              note="Anyone, on or off the platform, can open the page and register."
              defaultChecked={event?.visibility === "public"}
            />
            <Choice
              name="visibility"
              value="private"
              label="Private"
              note="Only members can see it. Choose which members below."
              defaultChecked={event ? event.visibility !== "public" : true}
            />
          </div>
          <div className="evf-row">
            {villages.length ? (
              <label className="field">
                <span>Hosted in</span>
                <select name="village_id" defaultValue={event?.village_id ?? homeVillageId ?? villages[0].id}>
                  {villages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} Village
                    </option>
                  ))}
                </select>
                <span className="hint">The Village it belongs to and is listed under, whoever it is open to.</span>
              </label>
            ) : null}
            <label className="field">
              <span>Which members</span>
              <select name="audience" defaultValue={currentAudience}>
                {audiences.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="evf-row">
            <label className="field">
              <span>Membership</span>
              <select name="tier" defaultValue={event?.tier ?? "all"}>
                <option value="all">All members</option>
                <option value="paid">Village Members only</option>
              </select>
              <span className="hint">
                Members from other Villages already need Village Membership to attend.
              </span>
            </label>
          </div>
          <div className="evf-list">
            <Toggle
              name="requires_approval"
              label="Approve each registration"
              note="Registrations wait on your list until you accept them."
              defaultChecked={event?.requires_approval ?? false}
            />
            <Toggle
              name="show_guest_list"
              label="Show the guest list to people who register"
              note="Seeing who is coming is half the reason people come."
              defaultChecked={event?.show_guest_list ?? true}
            />
          </div>
        </div>
      </section>

      <section className="evf-sec" {...stepProps("tickets", step !== at("tickets"))}>
        <h3 className="evf-title">Places and tickets</h3>
        <div className="evf-body">
          <div className="evf-row">
            <label className="field">
              <span>Capacity</span>
              <input name="capacity" type="number" min={1} required defaultValue={event?.capacity ?? 30} />
            </label>
            <label className="field">
              <span>Places for visiting members</span>
              <input name="visitor_places" type="number" min={0} defaultValue={event?.visitor_places ?? 0} />
            </label>
          </div>
          <div className="evf-row three">
            <label className="field">
              <span>Ticket price</span>
              <input
                name="price"
                type="number"
                min={0}
                step="0.01"
                defaultValue={event ? event.price_cents / 100 : 0}
              />
            </label>
            <label className="field">
              <span>Village Member price</span>
              <input
                name="member_price"
                type="number"
                min={0}
                step="0.01"
                defaultValue={event?.member_price_cents == null ? "" : event.member_price_cents / 100}
              />
            </label>
            <label className="field">
              <span>Currency</span>
              <select name="currency" defaultValue={event?.currency ?? "AED"}>
                <option value="AED">AED</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
            </label>
          </div>
          <p className="evf-aside">
            Zero is free. A small ticket makes people turn up. Leave the Village Member price
            empty and members pay the same as everybody else; zero makes it free for them.
          </p>
          <label className="field">
            <span>Refunds</span>
            <select name="refund_policy" defaultValue={event?.refund_policy ?? "48h"}>
              <option value="48h">Up to 48 hours before</option>
              <option value="none">No refunds</option>
              <option value="case">Case by case</option>
            </select>
          </label>
        </div>
      </section>

      <section className="evf-sec" {...stepProps("reminders", step !== at("reminders"))}>
        <h3 className="evf-title">Reminders</h3>
        <p className="evf-sub">Sent by email and in the platform to everyone registered.</p>
        <div className="evf-list">
          <Toggle name="remind_week" label="One week before" defaultChecked={event?.reminders?.week ?? false} />
          <Toggle name="remind_day" label="The day before" defaultChecked={event?.reminders?.day ?? true} />
          <Toggle name="remind_hour" label="One hour before" defaultChecked={event?.reminders?.hour ?? true} />
          <Toggle
            name="remind_changes"
            label="When the time, place or host changes"
            defaultChecked={event?.reminders?.changes ?? true}
          />
          <Toggle
            name="remind_thanks"
            label="A thank you the day after, with the next event"
            defaultChecked={event?.reminders?.thanks ?? true}
          />
        </div>
      </section>

      {event ? (
        <section className="evf-sec" {...stepProps("status", step !== at("status"))}>
          <h3 className="evf-title">Is it still on?</h3>
          <div className="evf-body">
            <label className="field">
              <span>Status</span>
              <select name="status" defaultValue={event.status ?? "published"}>
                <option value="published">On, and members can see it</option>
                <option value="draft">A draft, nobody sees it</option>
                <option value="cancelled">Called off</option>
              </select>
              <span className="hint">
                Calling it off tells everybody who was coming, on the platform
                and by email. Moving the time or the place tells them too.
              </span>
            </label>
          </div>
        </section>
      ) : null}

      <div className="evf-foot">
        {step > 0 ? (
          <button className="btn btn-ghost" type="button" onClick={() => go(step - 1)}>
            Back
          </button>
        ) : null}
        <span className="evf-count">
          Step {step + 1} of {steps.length}
        </span>
        {!last ? (
          <button className={`btn ${event ? "btn-ghost" : "btn-primary"}`} type="button" onClick={next}>
            Next
          </button>
        ) : null}
        {last || event ? (
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? "Saving" : event ? "Save changes" : "Publish event"}
          </button>
        ) : null}
      </div>
    </form>
  );
}

// What a step's section carries: its name, so a field can be traced back to
// it, and whether it is hidden.
function stepProps(key: string, hidden: boolean) {
  return {
    "data-step": key,
    id: `evf-step-${key}`,
    role: "tabpanel",
    "aria-labelledby": `evf-tab-${key}`,
    hidden,
  };
}

// A choice shown as a card, with its own dot for the selected one.
function Choice({
  name,
  value,
  label,
  note,
  defaultChecked,
  checked,
  onChange,
}: {
  name: string;
  value: string;
  label: string;
  note?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: () => void;
}) {
  return (
    <label className="evf-opt">
      <input
        type="radio"
        name={name}
        value={value}
        {...(checked === undefined ? { defaultChecked } : { checked, onChange })}
      />
      <b>{label}</b>
      {note ? <small>{note}</small> : null}
    </label>
  );
}

// A yes or no setting, as a switch on a row of a list.
function Toggle({
  name,
  label,
  note,
  defaultChecked,
}: {
  name: string;
  label: string;
  note?: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="evf-toggle">
      <span>
        <b>{label}</b>
        {note ? <small>{note}</small> : null}
      </span>
      <input type="checkbox" role="switch" name={name} defaultChecked={defaultChecked} />
    </label>
  );
}

export function DecisionButtons({
  registrationId,
  eventId,
}: {
  registrationId: string;
  eventId: string;
}) {
  const [, action, pending] = useActionState<EventFormState, FormData>(
    decideRegistration,
    {}
  );

  return (
    <form action={action} className="row">
      <input type="hidden" name="registration_id" value={registrationId} />
      <input type="hidden" name="event_id" value={eventId} />
      <button className="btn btn-primary" name="decision" value="confirmed" disabled={pending}>
        Approve
      </button>
      <button className="btn btn-ghost" name="decision" value="declined" disabled={pending}>
        Decline
      </button>
    </form>
  );
}

export function CheckInButton({
  registrationId,
  eventId,
  checkedIn,
}: {
  registrationId: string;
  eventId: string;
  checkedIn: boolean;
}) {
  const [, action, pending] = useActionState<EventFormState, FormData>(
    checkInGuest,
    {}
  );

  return (
    <form action={action}>
      <input type="hidden" name="registration_id" value={registrationId} />
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="checked_in" value={checkedIn ? "1" : "0"} />
      <button
        className={`btn ${checkedIn ? "btn-mint" : ""}`}
        type="submit"
        disabled={pending}
      >
        {checkedIn ? "Here" : "Check in"}
      </button>
    </form>
  );
}
// How people attend: in the room, online, or both. The venue and address
// show for a room, the joining link for online, all three for both. Any
// service's link works; the one it belongs to is named as it is pasted.
function AttendFields({
  initial,
  venue,
  address,
  link,
  releaseHours,
}: {
  initial: "in_person" | "online" | "hybrid";
  venue: string;
  address: string;
  link: string;
  releaseHours: number;
}) {
  const [attend, setAttend] = useState(initial);
  const [url, setUrl] = useState(link);
  const room = attend !== "online";
  const online = attend !== "in_person";
  const service = platformOf(url.trim());

  return (
    <>
      <div>
        <span className="evf-label">How people attend</span>
        <div className="evf-opts three" role="radiogroup" aria-label="How people attend">
          {(
            [
              ["in_person", "In person", "At a venue"],
              ["online", "Online", "Zoom, Google Meet, Teams or any link"],
              ["hybrid", "Both", "In the room and on a link"],
            ] as const
          ).map(([value, label, sub]) => (
            <Choice
              key={value}
              name="attend"
              value={value}
              label={label}
              note={sub}
              checked={attend === value}
              onChange={() => setAttend(value)}
            />
          ))}
        </div>
      </div>

      {room ? (
        <label className="field">
          <span>Venue</span>
          <input name="venue" defaultValue={venue} required={attend === "hybrid"} />
          <span className="hint">The name of the place, which everyone can see.</span>
        </label>
      ) : null}

      {online ? (
        <label className="field">
          <span>Joining link</span>
          <input
            name="online_url"
            type="url"
            inputMode="url"
            placeholder="https://zoom.us/j/..., https://meet.google.com/..., https://teams.microsoft.com/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <span className="hint">
            {service && service !== "Online link"
              ? `${service} link. `
              : url.trim()
                ? "Any link works. "
                : "Zoom, Google Meet, Microsoft Teams, Webex, YouTube or any other link. "}
            Guests whose place is confirmed see it near the time, and it goes out with their
            reminder. It can be added or changed later.
          </span>
        </label>
      ) : null}

      <div className="evf-row">
        {room ? (
          <label className="field">
            <span>Full address</span>
            <input name="address" defaultValue={address} />
            <span className="hint">
              Only those whose place is confirmed see it, and only near the time.
            </span>
          </label>
        ) : null}
        <label className="field">
          <span>Show {room && online ? "the address and link" : room ? "it" : "the link"} how many hours before?</span>
          <input name="release_hours" type="number" min={1} max={336} defaultValue={releaseHours} />
        </label>
      </div>
    </>
  );
}

// Writing to the guests (0103).
export function MessageGuestsForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useActionState<GuestTalkState, FormData>(messageGuests, {});
  return (
    <form action={action} className="talk-form" key={state.done ?? "fresh"}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">{state.done}</div> : null}
      <input type="hidden" name="event_id" value={eventId} />
      <label className="field">
        <span>To</span>
        <select name="audience" defaultValue="going">
          <option value="going">Everyone going</option>
          <option value="waiting">The waiting list</option>
          <option value="everyone">Everybody registered, waiting or asking</option>
        </select>
      </label>
      <label className="field">
        <span>Subject</span>
        <input name="subject" required maxLength={140} placeholder="Doors open at 18:30" />
      </label>
      <label className="field">
        <span>Message</span>
        <textarea name="body" required rows={5} placeholder="A blank line starts a new paragraph." />
      </label>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Sending" : "Send"}
      </button>
    </form>
  );
}

// Inviting people by email (0103).
export function InviteForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useActionState<GuestTalkState, FormData>(inviteToEvent, {});
  return (
    <form action={action} className="talk-form" key={state.done ?? "fresh"}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">{state.done}</div> : null}
      <input type="hidden" name="event_id" value={eventId} />
      <label className="field">
        <span>Email addresses</span>
        <textarea name="emails" required rows={3} placeholder="One per line, or separated by commas. Up to 50." />
      </label>
      <label className="field">
        <span>A line from you <em className="opt">optional</em></span>
        <input name="note" maxLength={600} placeholder="I think you would get a lot from this one." />
      </label>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Sending" : "Send invitations"}
      </button>
    </form>
  );
}
