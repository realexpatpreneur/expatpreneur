"use client";

import { useActionState, useState } from "react";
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

  return (
    <form action={action}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {event ? <input type="hidden" name="id" value={event.id} /> : null}

      <div className="panel" style={{ maxWidth: 820 }}>
        <h3>The event</h3>
        <label className="field" style={{ marginTop: 12 }}>
          <span>Title</span>
          <input name="title" required defaultValue={event?.title ?? ""} />
        </label>
        <div className="g2">
          <label className="field">
            <span>Date</span>
            <input name="date" type="date" required defaultValue={dateValue} />
          </label>
          <label className="field">
            <span>Start time</span>
            <input name="time" type="time" required defaultValue={timeValue} />
          </label>
        </div>
        <div className="g2">
          <label className="field">
            <span>End time</span>
            <input name="end_time" type="time" defaultValue={endValue} />
          </label>
          <Combo
            name="timezone"
            label="Time zone"
            options={TIMEZONES}
            value={zone}
          />
        </div>
        {!event ? (
          <div className="g2">
            <label className="field">
              <span>Repeats</span>
              <select name="repeat" defaultValue="none">
                <option value="none">Does not repeat</option>
                <option value="weekly">Every week</option>
                <option value="fortnightly">Every two weeks</option>
                <option value="monthly">Every month, same date</option>
              </select>
              <span className="hint">Each date gets its own page and guest list, and can be changed or called off on its own.</span>
            </label>
            <label className="field">
              <span>Number of dates</span>
              <input name="repeat_times" type="number" min={2} max={12} defaultValue={4} />
              <span className="hint">Including the first. Up to 12.</span>
            </label>
          </div>
        ) : null}
        <AttendFields
          initial={event ? (event.is_online ? (event.venue && event.venue.toLowerCase() !== "online" ? "hybrid" : "online") : "in_person") : "in_person"}
          venue={event?.venue && event.venue.toLowerCase() !== "online" ? event.venue : ""}
          address={event?.address ?? ""}
          link={event?.online_url ?? ""}
          releaseHours={event?.release_hours ?? 48}
        />
        <Uploader
          name="cover_url"
          folder="events"
          label="Cover image"
          hint="Wide works best. A photograph of the last one beats a graphic."
          current={event?.cover_url}
        />
        <label className="field">
          <span>Description</span>
          <textarea name="description" rows={4} defaultValue={event?.description ?? ""} />
        </label>
      </div>

      <div className="panel" style={{ maxWidth: 820, marginTop: 16 }}>
        <h3>Who can see it and register</h3>
        <label className="check" style={{ marginTop: 12 }}>
          <input
            type="radio"
            name="visibility"
            value="public"
            defaultChecked={event?.visibility === "public"}
          />
          <span>
            <b>Public</b>
            <small>
              Anyone, on or off the platform, can open the page and register.
            </small>
          </span>
        </label>
        <label className="check">
          <input
            type="radio"
            name="visibility"
            value="private"
            defaultChecked={event ? event.visibility !== "public" : true}
          />
          <span>
            <b>Private</b>
            <small>Only members can see it. Choose which members below.</small>
          </span>
        </label>

        <div className="g2">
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

        <label className="check">
          <input
            type="checkbox"
            name="requires_approval"
            defaultChecked={event?.requires_approval ?? false}
          />
          <span>
            <b>Approve each registration</b>
            <small>Registrations wait on your list until you accept them.</small>
          </span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="show_guest_list"
            defaultChecked={event?.show_guest_list ?? true}
          />
          <span>
            <b>Show the guest list to people who register</b>
            <small>Seeing who is coming is half the reason people come.</small>
          </span>
        </label>
      </div>

      <div className="panel" style={{ maxWidth: 820, marginTop: 16 }}>
        <h3>Places and tickets</h3>
        <div className="g2">
          <label className="field">
            <span>Capacity</span>
            <input
              name="capacity"
              type="number"
              min={1}
              required
              defaultValue={event?.capacity ?? 30}
            />
          </label>
          <label className="field">
            <span>Places for visiting members</span>
            <input
              name="visitor_places"
              type="number"
              min={0}
              defaultValue={event?.visitor_places ?? 0}
            />
          </label>
        </div>
        <div className="g2">
          <label className="field">
            <span>Ticket price</span>
            <input
              name="price"
              type="number"
              min={0}
              step="0.01"
              defaultValue={event ? event.price_cents / 100 : 0}
            />
            <span className="hint">Zero is free. A small ticket makes people turn up.</span>
          </label>
          <label className="field">
            <span>Village Member price</span>
            <input
              name="member_price"
              type="number"
              min={0}
              step="0.01"
              defaultValue={
                event?.member_price_cents == null
                  ? ""
                  : event.member_price_cents / 100
              }
            />
            <span className="hint">
              Leave empty and members pay the same as everybody else. Zero
              makes it free for them.
            </span>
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
        <label className="field">
          <span>Refunds</span>
          <select name="refund_policy" defaultValue={event?.refund_policy ?? "48h"}>
            <option value="48h">Up to 48 hours before</option>
            <option value="none">No refunds</option>
            <option value="case">Case by case</option>
          </select>
        </label>
      </div>

      <div className="panel" style={{ maxWidth: 820, marginTop: 16 }}>
        <h3>Reminders</h3>
        <p className="muted small">
          Sent by email and in the platform to everyone registered.
        </p>
        <label className="check">
          <input type="checkbox" name="remind_week" defaultChecked={event?.reminders?.week} />
          <span>
            <b>One week before</b>
          </span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="remind_day"
            defaultChecked={event?.reminders?.day ?? true}
          />
          <span>
            <b>The day before</b>
          </span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="remind_hour"
            defaultChecked={event?.reminders?.hour ?? true}
          />
          <span>
            <b>One hour before</b>
          </span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="remind_changes"
            defaultChecked={event?.reminders?.changes ?? true}
          />
          <span>
            <b>When the time, place or host changes</b>
          </span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="remind_thanks"
            defaultChecked={event?.reminders?.thanks ?? true}
          />
          <span>
            <b>A thank you the day after, with the next event</b>
          </span>
        </label>
      </div>

      {event ? (
        <div className="panel" style={{ maxWidth: 820, marginTop: 16 }}>
          <h3>Is it still on?</h3>
          <label className="field" style={{ marginTop: 12 }}>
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
      ) : null}

      <p style={{ marginTop: 16 }}>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Saving" : event ? "Save changes" : "Publish event"}
        </button>
      </p>
    </form>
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
      <fieldset className="field attend-pick">
        <legend>How people attend</legend>
        <div className="attend-opts">
          {(
            [
              ["in_person", "In person", "At a venue"],
              ["online", "Online", "Zoom, Google Meet, Teams or any link"],
              ["hybrid", "Both", "In the room and on a link"],
            ] as const
          ).map(([value, label, sub]) => (
            <label key={value} className={`attend-opt${attend === value ? " on" : ""}`}>
              <input
                type="radio"
                name="attend"
                value={value}
                checked={attend === value}
                onChange={() => setAttend(value)}
              />
              <b>{label}</b>
              <small>{sub}</small>
            </label>
          ))}
        </div>
      </fieldset>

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

      <div className="g2">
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
