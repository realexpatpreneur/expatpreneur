"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { sendMessage, type MessageState } from "./actions";
import { Ic } from "@/components/icon";

export type ChatMessage = {
  id: string;
  mine: boolean;
  body: string;
  created_at: string;
  read_at: string | null;
};

// Days and times are worked out in the reader's own browser, so a message
// sent at 9 in Lagos reads 9 in Lagos and 12 in Dubai.
function dayLabel(d: Date) {
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(today) - start(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }),
  });
}

const noop = () => () => {};

const clock = (d: Date) => d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

export function ChatLog({
  messages,
  them,
  empty,
}: {
  messages: ChatMessage[];
  them: string;
  empty: React.ReactNode;
}) {
  const end = useRef<HTMLDivElement>(null);
  // Days and times wait for the browser, which knows the reader's zone.
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false
  );

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, ready]);

  if (messages.length === 0) return <div className="cx-log cx-log-empty">{empty}</div>;

  // The last message of mine they have read, for the one "Seen" mark.
  const lastSeen = [...messages].reverse().find((m) => m.mine && m.read_at)?.id;

  const rows: React.ReactNode[] = [];
  let lastDay = "";
  messages.forEach((m, i) => {
    const d = new Date(m.created_at);
    const day = ready ? dayLabel(d) : "";
    if (ready && day !== lastDay) {
      rows.push(
        <div className="cx-day" key={`day-${m.id}`}>
          <span>{day}</span>
        </div>
      );
      lastDay = day;
    }
    const next = messages[i + 1];
    const prev = messages[i - 1];
    const close = (a?: ChatMessage, b?: ChatMessage) =>
      Boolean(a && b) &&
      a!.mine === b!.mine &&
      Math.abs(new Date(a!.created_at).getTime() - new Date(b!.created_at).getTime()) < 5 * 60000 &&
      (!ready || dayLabel(new Date(a!.created_at)) === dayLabel(new Date(b!.created_at)));
    const first = !close(prev, m);
    const last = !close(m, next);

    rows.push(
      <div
        className={`cx-msg ${m.mine ? "me" : "them"} ${first ? "first" : ""} ${last ? "last" : ""}`}
        key={m.id}
      >
        <div className="cx-bubble">{m.body}</div>
        {last ? (
          <small className="cx-meta">
            {m.mine ? "You" : them}
            {ready ? `, ${clock(d)}` : ""}
            {m.id === lastSeen ? <b> · Seen</b> : null}
          </small>
        ) : null}
      </div>
    );
  });

  return (
    <div className="cx-log">
      {rows}
      <div ref={end} />
    </div>
  );
}

export function Composer({ recipientId, them }: { recipientId: string; them: string }) {
  const [state, action, pending] = useActionState<MessageState, FormData>(sendMessage, {});
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [seen, setSeen] = useState(state);

  // A message that went through clears the box, worked out as the answer
  // arrives rather than after it.
  if (state !== seen) {
    setSeen(state);
    if (state.done) setText("");
  }

  const grow = () => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  useEffect(() => {
    if (state.done) {
      requestAnimationFrame(() => {
        grow();
        box.current?.focus();
      });
    }
  }, [state]);

  return (
    <form ref={form} action={action} className="cx-compose">
      {state.error ? <div className="flag hold cx-err">{state.error}</div> : null}
      <input type="hidden" name="recipient_id" value={recipientId} />
      <label className="sr-only" htmlFor="cx-body">
        Message {them}
      </label>
      <textarea
        id="cx-body"
        ref={box}
        name="body"
        rows={1}
        value={text}
        placeholder={`Message ${them}`}
        onChange={(e) => {
          setText(e.target.value);
          grow();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (text.trim() && !pending) form.current?.requestSubmit();
          }
        }}
      />
      <button
        type="submit"
        className="cx-send"
        disabled={pending || !text.trim()}
        aria-label={pending ? "Sending" : "Send"}
      >
        <Ic name="send" />
      </button>
    </form>
  );
}
