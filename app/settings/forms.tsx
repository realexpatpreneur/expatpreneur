"use client";

import { useActionState, useState } from "react";
import {
  saveAccount,
  saveProfile,
  saveNotificationPrefs,
  savePrivacy,
  askAboutMyData,
  unblockMember,
  leaveCommunity,
  saveScope,
  type SettingsState,
} from "./actions";
import { Uploader } from "@/components/uploader";
import { Ic } from "@/components/icon";
import { Combo } from "@/components/combo";
import { TIMEZONES } from "@/lib/lists/timezones";
import { COUNTRIES } from "@/lib/lists/countries";
import { LANGUAGES } from "@/lib/lists/languages";

// ---------------------------------------------------------------- Account

export function AccountForm({
  account,
  languages,
}: {
  account: {
    email: string;
    phone: string | null;
    time_zone: string;
    language: string;
  };
  // What the platform is actually available in, from the Global team's
  // own settings, rather than a list typed in here that promises
  // translations nobody has written.
  languages: string[];
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    saveAccount,
    {}
  );

  return (
    <form action={action} className="panel">
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}

      <div className="g2">
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" defaultValue={account.email} />
        </label>
        <label className="field">
          <span>Phone (WhatsApp)</span>
          <input name="phone" defaultValue={account.phone ?? ""} />
          <span className="hint">
            Used by Local Admins to add you to your groups. Never shown on
            your profile.
          </span>
        </label>
      </div>

      <div className="g2">
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" placeholder={"\u2022".repeat(8)} />
          <span className="hint">
            Leave it empty to keep signing in by emailed link.
          </span>
        </label>
        <Combo
          name="time_zone"
          label="Time zone"
          options={TIMEZONES}
          value={account.time_zone}
        />
      </div>

      <label className="field">
        <span>Language</span>
        <select name="language" defaultValue={account.language}>
          {languages.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------- Profile

export function ProfileSettingsForm({
  profile,
}: {
  profile: {
    full_name: string;
    avatar_url: string | null;
    headline: string | null;
    business_name: string | null;
    industry: string | null;
    bio: string | null;
    can_help_with: string | null;
    looking_for: string | null;
    languages: string[] | null;
    markets_known: string[] | null;
    lived_in: string[] | null;
  };
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    saveProfile,
    {}
  );

  return (
    <form action={action} className="panel">
      <h3>Your profile</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}

      <Uploader
        name="avatar_url"
        folder="avatars"
        label="Photograph"
        current={profile.avatar_url}
      />

      <label className="field">
        <span>Your name</span>
        <input name="full_name" required defaultValue={profile.full_name} />
      </label>

      <label className="field">
        <span>Headline</span>
        <input name="headline" defaultValue={profile.headline ?? ""} />
      </label>

      <div className="g2">
        <label className="field">
          <span>Business</span>
          <input name="business_name" defaultValue={profile.business_name ?? ""} />
        </label>
        <label className="field">
          <span>Industry</span>
          <input name="industry" defaultValue={profile.industry ?? ""} />
        </label>
      </div>

      <label className="field">
        <span>About you</span>
        <textarea name="bio" rows={4} defaultValue={profile.bio ?? ""} />
      </label>

      <label className="field">
        <span>What you can help with</span>
        <textarea
          name="can_help_with"
          rows={2}
          defaultValue={profile.can_help_with ?? ""}
        />
      </label>

      <label className="field">
        <span>What you are looking for</span>
        <textarea
          name="looking_for"
          rows={2}
          defaultValue={profile.looking_for ?? ""}
        />
        <span className="hint">Members only. Never public.</span>
      </label>

      <Combo
        name="languages"
        label="Languages"
        options={LANGUAGES}
        multi
        value={profile.languages ?? []}
      />

      <div className="g2">
        <Combo
          name="markets_known"
          label="Markets you know"
          options={COUNTRIES}
          multi
          value={profile.markets_known ?? []}
        />
        <Combo
          name="lived_in"
          label="Where you have lived"
          options={COUNTRIES}
          multi
          value={profile.lived_in ?? []}
        />
      </div>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

// ---------------------------------------------------------- Notifications

export function NotificationForm({
  prefs,
}: {
  prefs: {
    replies: boolean;
    messages: boolean;
    events: boolean;
    announcements: boolean;
    digest: boolean;
    newsletter: boolean;
  };
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    saveNotificationPrefs,
    {}
  );

  // Every row said "Email and push". There is no push: no service
  // worker, no VAPID key, no Notification call anywhere in app, lib,
  // components or public. So that half was never true and is gone.
  //
  // Two rows are gone with it. Replies had nothing that sends one, so
  // the switch controlled nothing, and the reply itself always appears in
  // the bell whatever it was set to. Weekly digest is not even a case in
  // wants_email and no job anywhere produces a Monday summary: the only
  // two scheduled jobs are the event reminders and the recordings tidy.
  // Either can come back the day something sends it.
  //
  // Event reminders used to say "in your time zone". profiles.time_zone
  // is written in these settings and read back only to draw its own
  // select; the job fires on absolute hours and formats times in the
  // event's zone.
  const rows: [keyof typeof prefs, string, string][] = [
    [
      "messages",
      "New messages",
      "By email. Important because daily chat is on WhatsApp.",
    ],
    ["events", "Event reminders", "By email, the day before and an hour before"],
    ["announcements", "Village announcements", "By email"],
    [
      "newsletter",
      "Newsletter and news",
      "Marketing emails, separate from service messages",
    ],
  ];

  return (
    <form action={action} className="panel">
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}

      {rows.map(([key, label, hint]) => (
        <label className="check" key={key}>
          <input type="checkbox" name={key} defaultChecked={prefs[key]} />
          <span>
            <b>{label}</b>
            {hint ? <small>{hint}</small> : null}
          </span>
        </label>
      ))}

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------- Privacy

export function PrivacyForm({
  privacy,
}: {
  privacy: {
    public_profile: boolean;
    show_business: boolean;
    findable_elsewhere: boolean;
  };
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    savePrivacy,
    {}
  );

  return (
    <form action={action} className="panel">
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}

      <label className="check">
        <input
          type="checkbox"
          name="public_profile"
          defaultChecked={privacy.public_profile}
        />
        <span>
          <b>Show my public profile on the website</b>
          <small>
            Business, offers, expat journey, nationalities and languages
          </small>
        </span>
      </label>

      <label className="check">
        <input
          type="checkbox"
          name="show_business"
          defaultChecked={privacy.show_business}
        />
        <span>
          <b>Show my business in the public marketplace</b>
        </span>
      </label>

      <label className="check">
        <input
          type="checkbox"
          name="findable_elsewhere"
          defaultChecked={privacy.findable_elsewhere}
        />
        <span>
          <b>Let members in other Villages find me</b>
        </span>
      </label>

      <p className="muted small" style={{ marginTop: 8 }}>
        What you are looking for is always members only. Your email and phone
        are never public.
      </p>

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

export function MyDataButtons() {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    askAboutMyData,
    {}
  );

  if (state.done === "asked") {
    return (
      <div className="flag ok">
        Asked. The Global team has it and will be in touch.
      </div>
    );
  }

  return (
    <form action={action} className="row">
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <button className="btn btn-ghost" name="kind" value="export" disabled={pending}>
        Export my data
      </button>
      <button className="btn btn-ghost" name="kind" value="delete" disabled={pending}>
        Delete my account
      </button>
    </form>
  );
}

export function UnblockButton({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  const [, action, pending] = useActionState<SettingsState, FormData>(
    unblockMember,
    {}
  );

  return (
    <form action={action}>
      <input type="hidden" name="blocked_id" value={id} />
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Unblocking" : `Unblock ${name}`}
      </button>
    </form>
  );
}

export function LeaveForm() {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    leaveCommunity,
    {}
  );

  return (
    <form action={action}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <label className="field">
        <span>Type LEAVE to confirm</span>
        <input name="confirm" placeholder="LEAVE" />
      </label>
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Leaving" : "Leave the community"}
      </button>
    </form>
  );
}
// ------------------------------------------------- Local, Global or both

export function ScopeForm({
  scope,
  villageName,
  framed = false,
}: {
  scope: string | null;
  villageName: string | null;
  // On the home page the choice is its own card, with a heading and the
  // button in a bar along the bottom. In Settings it sits in a panel.
  framed?: boolean;
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveScope, {});
  const [picked, setPicked] = useState(scope ?? "");
  const city = villageName ?? "Your city";
  const choices: [string, string, string, string][] = [
    ["local", "pin", `${city} only`, "Your city, its Circles and its events."],
    ["both", "rings", `${city} and Global`, "Your city, plus global events, an online Circle and members in every Village."],
    ["global", "globe", "Global only", "Online: global events, an online Circle and members in every Village, without the city side."],
  ];

  const options = (
    <div className="sc-opts" role="radiogroup" aria-label="Where you take part">
      {choices.map(([value, icon, title, line]) => (
        <label className="sc-opt" key={value}>
          <input
            type="radio"
            name="scope"
            value={value}
            checked={picked === value}
            onChange={() => setPicked(value)}
          />
          <span className="sc-ic">
            <Ic name={icon} />
          </span>
          <b>{title}</b>
          <small>{line}</small>
          <span className="sc-tick" aria-hidden>
            <Ic name="check" />
          </span>
        </label>
      ))}
    </div>
  );

  const flags = (
    <>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}
    </>
  );

  if (framed) {
    return (
      <form action={action} className="ob-card">
        <div className="ob-head">
          <span className="ob-ic">
            <Ic name="globe" />
          </span>
          <div>
            <h2>Where do you take part?</h2>
            <p>Choose once. You can change it any time in Settings.</p>
          </div>
        </div>
        <div className="ob-body">
          {options}
          {flags}
        </div>
        <div className="ob-foot">
          <span>{picked ? "You can change this later." : "Pick one to carry on."}</span>
          <button className="btn btn-primary" type="submit" disabled={pending || !picked}>
            {pending ? "Saving" : "Save"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form action={action} className="sc-form">
      {options}
      {flags}
      <div>
        <button className="btn btn-primary btn-sm" type="submit" disabled={pending || !picked}>
          {pending ? "Saving" : "Save"}
        </button>
      </div>
    </form>
  );
}
