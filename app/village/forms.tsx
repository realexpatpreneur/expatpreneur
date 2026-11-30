"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Av } from "@/components/bits";
import { Ic } from "@/components/icon";
import { createPost, replyToPost, closePost, type PostState } from "./actions";

const TOPICS = ["Suppliers", "Hiring", "Licensing", "Banking", "Expertise", "Introductions"];

// The posting form, with the post drawn beside it as it will appear in
// the feed while it is being written.
export function PostForm({
  villageName,
  name = "You",
  avatar = null,
  headline = null,
  initialKind = "ask",
}: {
  villageName: string | null;
  name?: string;
  avatar?: string | null;
  headline?: string | null;
  initialKind?: "ask" | "offer";
}) {
  const [state, action, pending] = useActionState<PostState, FormData>(
    createPost,
    {}
  );
  const [kind, setKind] = useState<"ask" | "offer">(initialKind);
  const [reach, setReach] = useState<"village" | "all_villages">("village");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState("");

  const ask = kind === "ask";
  const here = villageName ? `${villageName} Village` : "Your Village";
  const ready = title.trim().length > 0 && body.trim().length > 0;

  return (
    <div className="ao-grid">
      <form action={action} className="ao-card">
        {state.error ? <div className="flag hold">{state.error}</div> : null}
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="reach" value={reach} />

        <div className="ao-sec">
          <div className="ao-seg" role="radiogroup" aria-label="Are you asking or offering?">
            <button type="button" role="radio" aria-checked={ask} onClick={() => setKind("ask")}>
              <Ic name="hand" />
              Ask
            </button>
            <button type="button" role="radio" aria-checked={!ask} onClick={() => setKind("offer")}>
              <Ic name="heart" />
              Offer
            </button>
          </div>
          <p className="ao-seg-note">
            {ask
              ? "You need a supplier, an introduction or an answer."
              : "You have time, a resource, a space or know how to share."}
          </p>
        </div>

        <div className="ao-sec">
          <label className="ao-lab" htmlFor="post-title">
            Title
            <small>
              {title.length} / 120
            </small>
          </label>
          <input
            id="post-title"
            className="ao-inp ao-title"
            name="title"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={ask ? "Looking for a customs broker who knows food imports" : "A free hour on pricing for anyone launching a service"}
          />
          <label className="ao-lab" htmlFor="post-body" style={{ marginTop: 18 }}>
            The detail
          </label>
          <textarea
            id="post-body"
            className="ao-inp"
            name="body"
            required
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={ask ? "What you have tried, by when, and what a good answer looks like" : "What you are offering, to whom, and how to take you up on it"}
          />
        </div>

        <div className="ao-sec">
          <span className="ao-lab">What is it about?</span>
          <div className="ao-chips">
            {TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                className="ao-chip"
                aria-pressed={topic === t}
                onClick={() => setTopic(topic === t ? "" : t)}
              >
                {t}
              </button>
            ))}
            <input
              className="ao-inp ao-own"
              name={TOPICS.includes(topic) ? undefined : "category"}
              value={TOPICS.includes(topic) ? "" : topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Or name it yourself"
              aria-label="Topic"
            />
            {TOPICS.includes(topic) ? <input type="hidden" name="category" value={topic} /> : null}
          </div>
        </div>

        <div className="ao-sec">
          <span className="ao-lab">Who should see it?</span>
          <div className="ao-reach" role="radiogroup" aria-label="Who should see it?">
            <button type="button" role="radio" aria-checked={reach === "village"} onClick={() => setReach("village")}>
              <span className="ao-dot" />
              <span>
                <b>{villageName ? `${villageName} Village only` : "My Village only"}</b>
                <small>The people you see at events</small>
              </span>
            </button>
            <button type="button" role="radio" aria-checked={reach === "all_villages"} onClick={() => setReach("all_villages")}>
              <span className="ao-dot" />
              <span>
                <b>Every Village</b>
                <small>Best for markets you are entering</small>
              </span>
            </button>
          </div>
          <p className="ao-hint">
            Members in other Villages can read either way. Replying across Villages is part of Village Membership.
          </p>
        </div>

        <div className="ao-foot">
          <span>No pitching. You can mark it sorted later.</span>
          <Link className="btn btn-ghost" href="/my-village">
            Cancel
          </Link>
          <button className="btn btn-primary" type="submit" disabled={pending || !ready}>
            {pending ? "Posting" : ask ? "Post your Ask" : "Post your Offer"}
          </button>
        </div>
      </form>

      <aside className="ao-side">
        <div className="ao-pv">
          <small className="ao-pv-label">Preview</small>
          <div className="ao-pv-post">
            <div className="ao-pv-who">
              <Av name={name} src={avatar} />
              <span>
                <b>{name}</b>
                <small>{[headline, "just now"].filter(Boolean).join(" · ")}</small>
              </span>
            </div>
            <span className={`ao-kind ${ask ? "ask" : "offer"}`}>
              {ask ? "Ask" : "Offer"}
              {topic.trim() ? ` · ${topic.trim()}` : ""}
            </span>
            <h3 className={title.trim() ? "" : "ao-ghost"}>
              {title.trim() || (ask ? "Your Ask appears here" : "Your Offer appears here")}
            </h3>
            {body.trim() ? <p>{body}</p> : <p className="ao-ghost">The detail shows here.</p>}
            <div className="ao-pv-foot">
              <Ic name={reach === "village" ? "pin" : "globe"} />
              {reach === "village" ? `Seen by ${here}` : "Seen in every Village"}
            </div>
          </div>
        </div>

        <div className="ao-tips">
          <b>Posts that get answered</b>
          <ol>
            <li>
              <b>Name the thing.</b> A photographer who has shot hotel rooms beats any creatives.
            </li>
            <li>
              <b>Give a date.</b> People reply faster when they know it is this week.
            </li>
            <li>
              <b>Close the loop.</b> Mark it sorted and say who helped. It is how trust builds here.
            </li>
          </ol>
        </div>
      </aside>
    </div>
  );
}

export function ReplyForm({
  askId,
  people = [],
}: {
  askId: string;
  // Members this reply can point at. Empty and the picker is left out.
  people?: { id: string; full_name: string; headline?: string | null }[];
}) {
  const [state, action, pending] = useActionState<PostState, FormData>(
    replyToPost,
    {}
  );
  const [picked, setPicked] = useState<string[]>([]);

  return (
    <form action={action}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="ask_id" value={askId} />
      <label className="field">
        <span>Your reply</span>
        <textarea name="body" rows={3} required />
      </label>

      {people.length ? (
        <fieldset className="field touch">
          <legend>Put them in touch with somebody</legend>
          <div className="touch-list">
            {people.map((p) => {
              const on = picked.includes(p.id);
              return (
                <label key={p.id} className={`touch-chip${on ? " on" : ""}`}>
                  <input
                    type="checkbox"
                    name="mentions"
                    value={p.id}
                    checked={on}
                    disabled={!on && picked.length >= 3}
                    onChange={() =>
                      setPicked((list) => (on ? list.filter((x) => x !== p.id) : [...list, p.id]))
                    }
                  />
                  <Av name={p.full_name} className="av-sm" />
                  <span>
                    <b>{p.full_name}</b>
                    {p.headline ? <small>{p.headline}</small> : null}
                  </span>
                </label>
              );
            })}
          </div>
          <span className="hint">
            Up to three. Everybody you choose is told, and their names appear under your reply.
          </span>
        </fieldset>
      ) : null}

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Sending" : "Reply"}
      </button>
    </form>
  );
}

// The post a new member finds already written for them, out of the two
// answers they gave when they asked to join. They edit it and post it.
export function IntroduceForm({
  lookingFor,
  canHelpWith,
  name,
  fullName,
  avatar = null,
  villageName = null,
}: {
  lookingFor: string;
  canHelpWith: string;
  name: string;
  fullName?: string;
  avatar?: string | null;
  villageName?: string | null;
}) {
  const [state, action, pending] = useActionState<PostState, FormData>(
    createPost,
    {}
  );
  const draft = [
    canHelpWith ? `What I can help with: ${canHelpWith}` : "",
    lookingFor ? `What I am looking for: ${lookingFor}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const [editing, setEditing] = useState(!draft);
  const [title, setTitle] = useState(`${name} has joined`);
  const [body, setBody] = useState(draft);
  const where = villageName ? `${villageName} Village` : "your Village";
  const ready = title.trim().length > 0 && body.trim().length > 0;

  // A slim row with the drafted introduction in one line, posted as it is
  // or opened to edit first. Nothing large sits above the feed unless the
  // member asks for it.
  return (
    <form action={action} className={`hi-card ${editing ? "open" : ""}`}>
      <input type="hidden" name="kind" value="introduction" />
      {editing ? null : (
        <>
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="body" value={body} />
        </>
      )}

      <div className="hi-row">
        <span className="hi-face">
          <Av name={fullName ?? name} src={avatar} />
          <i aria-hidden>
            <Ic name="hand" />
          </i>
        </span>
        <div className="hi-t">
          <b>Say hello to {where}</b>
          {editing ? (
            <small>Members read introductions first. Say what you do and what you need.</small>
          ) : (
            <small className="hi-quote">
              {title}. {body.replace(/\s+/g, " ")}
            </small>
          )}
        </div>
        {editing ? null : (
          <div className="hi-act">
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
              Edit first
            </button>
            <button className="btn btn-primary" type="submit" disabled={pending || !ready}>
              {pending ? "Posting" : "Post it"}
            </button>
          </div>
        )}
      </div>

      {state.error ? <div className="flag hold hi-flag">{state.error}</div> : null}

      {editing ? (
        <div className="hi-edit">
          <label className="field">
            <span>Title</span>
            <input name="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>Your introduction</span>
            <textarea
              name="body"
              rows={5}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What you do, what you can help with, and what you are looking for."
            />
          </label>
          <div className="hi-foot">
            {draft ? (
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                Cancel
              </button>
            ) : null}
            <button className="btn btn-primary" type="submit" disabled={pending || !ready}>
              {pending ? "Posting" : "Post your introduction"}
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
}

export function CloseForm({ askId }: { askId: string }) {
  const [state, action, pending] = useActionState<PostState, FormData>(
    closePost,
    {}
  );

  return (
    <form action={action} className="panel panel-wash">
      <h3>Did this get sorted?</h3>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      <input type="hidden" name="ask_id" value={askId} />
      <label className="field">
        <span>What happened, in a line</span>
        <input name="outcome" placeholder="Who helped, and how it turned out" />
        <span className="hint">
          Closed posts show the Village that asking here works.
        </span>
      </label>
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {pending ? "Saving" : "Mark as sorted"}
      </button>
    </form>
  );
}