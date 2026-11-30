"use client";

import { useActionState, useState } from "react";
import { saveReport, type TestState } from "./actions";
import { ShotUploader } from "@/components/shot-uploader";
import { Ic } from "@/components/icon";

// The browser and screen the test is being done on, filled in for the
// tester and left for them to correct.
function thisDevice() {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "A browser";
  const system = /iPhone|iPad|iPod/.test(ua)
    ? "iPhone or iPad"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "Mac"
          : /Linux/.test(ua)
            ? "Linux"
            : "another system";
  return `${browser} on ${system}, window ${window.innerWidth} by ${window.innerHeight}`;
}

const RESULTS: [string, string, string, string][] = [
  ["passed", "check", "Passed", "It did what the task says it should."],
  ["failed", "x", "Failed", "Something went wrong or looked wrong."],
  ["blocked", "lock", "Blocked", "You could not get far enough to test it."],
];

export function ReportForm({
  runId,
  folder,
  initial,
  shots,
  submitted,
}: {
  runId: string;
  folder: string;
  initial: { result: string | null; notes: string | null; steps: string | null; device: string | null };
  shots: { path: string; url: string }[];
  submitted: boolean;
}) {
  const [state, action, pending] = useActionState<TestState, FormData>(saveReport, {});
  const [result, setResult] = useState(initial.result ?? "");
  const [device, setDevice] = useState(() => initial.device ?? thisDevice());

  return (
    <form action={action} className="tr-form">
      <input type="hidden" name="run_id" value={runId} />
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done === "sent" ? (
        <div className="flag ok">Sent. The Global team will look at it and you will hear back here.</div>
      ) : null}
      {state.done === "saved" ? <div className="flag ok">Saved. Send it when you are ready.</div> : null}

      <div className="tr-sec">
        <span className="tr-lab">How did it go?</span>
        <div className="tr-results" role="radiogroup" aria-label="How did it go?">
          {RESULTS.map(([value, icon, title, line]) => (
            <label className={`tr-result tr-${value}`} key={value}>
              <input
                type="radio"
                name="result"
                value={value}
                checked={result === value}
                onChange={() => setResult(value)}
              />
              <span className="tr-result-ic">
                <Ic name={icon} />
              </span>
              <b>{title}</b>
              <small>{line}</small>
            </label>
          ))}
        </div>
      </div>

      <div className="tr-sec">
        <label className="field">
          <span>What happened</span>
          <textarea
            name="notes"
            rows={5}
            defaultValue={initial.notes ?? ""}
            placeholder="What you did, what you saw, and how it compared with what the task expected."
          />
        </label>
        {result === "failed" || result === "blocked" || initial.steps ? (
          <label className="field">
            <span>Steps to make it happen again</span>
            <textarea
              name="steps"
              rows={4}
              defaultValue={initial.steps ?? ""}
              placeholder={"1. Open the page\n2. Press the button\n3. See the error"}
            />
          </label>
        ) : null}
      </div>

      <div className="tr-sec">
        <ShotUploader folder={folder} initial={shots} />
        <label className="field">
          <span>Browser and device</span>
          <input
            name="device"
            value={device}
            onChange={(e) => setDevice(e.target.value)}
            suppressHydrationWarning
          />
          <span className="hint">Filled in for you. Correct it if you tested somewhere else.</span>
        </label>
      </div>

      <div className="tr-foot">
        <span>{submitted ? "Sending again puts it back in the queue for review." : "Save as you go, then send it for review."}</span>
        <button className="btn btn-ghost" type="submit" name="intent" value="draft" disabled={pending}>
          Save
        </button>
        <button className="btn btn-primary" type="submit" name="intent" value="submit" disabled={pending}>
          {pending ? "Sending" : submitted ? "Send again" : "Send for review"}
        </button>
      </div>
    </form>
  );
}
