"use client";

import { useActionState } from "react";
import { Uploader } from "@/components/uploader";
import {
  updateMember,
  saveCircle,
  completeWhatsappTask,
  sendAnnouncement,
  type MemberAdminState,
} from "./actions";

export function MemberForm({
  base = "/admin/members",
  id,
  circles,
  circleId,
  status,
  plan,
  complimentary,
  complimentaryReason,
}: {
  base?: string;
  id: string;
  circles: { id: string; name: string; places_left: number }[];
  circleId: string | null;
  status: string;
  plan: string;
  complimentary: boolean;
  complimentaryReason: string | null;
}) {
  const [state, action, pending] = useActionState<MemberAdminState, FormData>(
    updateMember,
    {}
  );

  return (
    <form action={action} className="panel">
      <h3>Membership</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="base" value={base} />

      <label className="field" style={{ marginTop: 12 }}>
        <span>Circle</span>
        <select name="circle_id" defaultValue={circleId ?? ""}>
          <option value="">Not placed yet</option>
          {circles.map((circle) => (
            <option key={circle.id} value={circle.id}>
              {circle.name}, {circle.places_left} places left
            </option>
          ))}
        </select>
        <span className="hint">
          Moving someone adds a WhatsApp task, so the groups stay in step.
        </span>
      </label>

      <label className="field">
        <span>Status</span>
        <select name="status" defaultValue={status}>
          <option value="onboarding">Onboarding</option>
          <option value="active">Active</option>
          <option value="quiet">Quiet</option>
          <option value="left">Left</option>
          <option value="removed">Removed</option>
        </select>
      </label>

      <label className="field">
        <span>Plan</span>
        <select name="plan" defaultValue={plan}>
          <option value="member">Member</option>
          <option value="paid">Village Member</option>
        </select>
        <span className="hint">
          Set by hand until payments are live, then Stripe keeps it right.
        </span>
      </label>

      <label className="check" style={{ marginTop: 12 }}>
        <input
          type="checkbox"
          name="complimentary"
          defaultChecked={complimentary}
        />
        <span>
          <b>Complimentary membership</b>
          <small>
            Everything a Village Member has, without going through checkout.
          </small>
        </span>
      </label>

      <label className="field">
        <span>Why</span>
        <input
          name="complimentary_reason"
          defaultValue={complimentaryReason ?? ""}
          placeholder="Local Admin, Dubai"
        />
        <span className="hint">
          Kept with the record so the next admin knows. Only used when the box
          above is ticked.
        </span>
      </label>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

export function CircleForm({
  villages,
  circle,
}: {
  villages: { id: string; name: string }[];
  circle?: {
    id: string;
    name: string;
    whatsapp_url: string | null;
    status: string;
    village_id: string;
    cover_url?: string | null;
  };
}) {
  const [state, action, pending] = useActionState<MemberAdminState, FormData>(
    saveCircle,
    {}
  );

  return (
    <form action={action} className="panel">
      <h3>{circle ? `Edit ${circle.name}` : "New Circle"}</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {circle ? <input type="hidden" name="id" value={circle.id} /> : null}

      <label className="field" style={{ marginTop: 12 }}>
        <span>Name</span>
        <input name="name" required defaultValue={circle?.name ?? ""} />
      </label>

      {circle ? null : (
        <label className="field">
          <span>Village</span>
          <select name="village_id" defaultValue={villages[0]?.id}>
            {villages.map((village) => (
              <option key={village.id} value={village.id}>
                {village.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="field">
        <Uploader
          name="cover_url"
          folder="circles"
          label="Banner image"
          hint="Across the top of the Circle page and on its card. A wide photo works best. Until one is added, the Circle shows one of the site's photos of members."
          current={circle?.cover_url ?? null}
        />
      </div>

      <label className="field">
        <span>WhatsApp group link</span>
        <input
          name="whatsapp_url"
          defaultValue={circle?.whatsapp_url ?? ""}
          placeholder="https://chat.whatsapp.com/..."
        />
        <span className="hint">
          New members see this on the page they land on after joining.
        </span>
      </label>

      <label className="field">
        <span>Status</span>
        <select name="status" defaultValue={circle?.status ?? "preparing"}>
          <option value="preparing">Preparing</option>
          <option value="welcoming">Welcoming</option>
          <option value="full">Full</option>
          <option value="closed">Closed</option>
        </select>
      </label>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

export function TaskDone({ taskId }: { taskId: string }) {
  const [, action, pending] = useActionState<MemberAdminState, FormData>(
    completeWhatsappTask,
    {}
  );

  return (
    <form action={action}>
      <input type="hidden" name="task_id" value={taskId} />
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Saving" : "Done"}
      </button>
    </form>
  );
}

export function AnnouncementForm({ villageName }: { villageName: string | null }) {
  const [state, action, pending] = useActionState<MemberAdminState, FormData>(
    sendAnnouncement,
    {}
  );

  return (
    <form action={action} className="panel" style={{ maxWidth: 720 }}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}

      {/* This was a choice between the Village and "One Circle". The
          answer was written to the row and read by nothing, there was no
          Circle to pick, and sendAnnouncement tells every active member
          of the whole Village either way, so choosing a Circle sent it to
          everybody and then said "Sent." It goes to the Village, and says
          so, until there is something to choose with. */}
      <input type="hidden" name="audience" value="village" />
      <p className="muted small">
        Everybody active in{" "}
        {villageName ? `the ${villageName} Village` : "your Village"} hears
        this once, in the platform and by email.
      </p>

      <label className="field">
        <span>Title</span>
        <input name="title" required />
      </label>

      <label className="field">
        <span>Message</span>
        <textarea name="body" rows={5} required />
      </label>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Sending" : "Send"}
      </button>
    </form>
  );
}