"use client";

import { useActionState, useState } from "react";
import { saveTask, reviewRun, addWalkthrough, type TaskState } from "./actions";
import { createClient } from "@/lib/supabase/client";
import { assignRole, type GlobalState } from "../actions";
import { LEVELS, KINDS } from "@/lib/testing-levels";

type Person = { id: string; full_name: string; tests?: string[] };

// A task's area reads "Level · Kind". An older area that does not is
// kept as it was unless a level or kind is chosen.
function readArea(area: string | null | undefined) {
  const [a = "", b = ""] = (area ?? "").split("·").map((v) => v.trim());
  const level = (LEVELS as readonly string[]).includes(a) ? a : "";
  const kind = KINDS.includes(b) ? b : "";
  return { level, kind, other: !level && !kind && area ? area : "" };
}

export function TaskForm({
  task,
  testers,
  chosen = [],
}: {
  task?: {
    id: string;
    title: string;
    area: string | null;
    instructions: string;
    expected: string | null;
    start_path: string | null;
    priority: string;
    status: string;
    for_everyone: boolean;
    due_on: string | null;
  };
  testers: Person[];
  chosen?: string[];
}) {
  const [state, action, pending] = useActionState<TaskState, FormData>(saveTask, {});
  const [audience, setAudience] = useState(task && !task.for_everyone ? "chosen" : "everyone");
  const was = readArea(task?.area);
  const [level, setLevel] = useState(was.level);
  const reach = testers.filter((p) => !level || (p.tests ?? []).includes(level)).length;

  return (
    <form action={action} className="tg-form">
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}
      {task ? <input type="hidden" name="id" value={task.id} /> : null}

      <label className="field">
        <span>Title</span>
        <input name="title" required defaultValue={task?.title ?? ""} placeholder="Register for a paid event as a visitor" />
      </label>
      {was.other ? <input type="hidden" name="area_keep" value={was.other} /> : null}
      <div className="g3">
        <label className="field">
          <span>Who tests it</span>
          <select name="level" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">No level, every tester</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <span className="hint">
            {level
              ? `Only testers who test ${level} see it, unless you choose testers below.`
              : was.other
                ? `Now filed under "${was.other}".`
                : "Every tester sees it."}
          </span>
        </label>
        <label className="field">
          <span>Kind of test</span>
          <select name="kind" defaultValue={was.kind}>
            <option value="">Not set</option>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Start page</span>
          <input name="start_path" defaultValue={task?.start_path ?? ""} placeholder="/events" />
          <span className="hint">A page on this site where the tester begins.</span>
        </label>
      </div>
      <label className="field">
        <span>What to do</span>
        <textarea
          name="instructions"
          rows={18}
          required
          defaultValue={task?.instructions ?? ""}
          placeholder={"1. Sign out\n2. Open the Paris event\n3. Register as a guest and pay"}
        />
      </label>
      <label className="field">
        <span>What should happen</span>
        <textarea
          name="expected"
          rows={3}
          defaultValue={task?.expected ?? ""}
          placeholder="A confirmation page, then an email with the ticket."
        />
      </label>
      <div className="g3">
        <label className="field">
          <span>Priority</span>
          <select name="priority" defaultValue={task?.priority ?? "normal"}>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </label>
        <label className="field">
          <span>Wanted by</span>
          <input name="due_on" type="date" defaultValue={task?.due_on ?? ""} />
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={task?.status ?? "open"}>
            <option value="open">Open to testers</option>
            <option value="draft">Draft, nobody sees it</option>
            <option value="closed">Closed</option>
          </select>
        </label>
      </div>

      <div className="field">
        <span>Who it is for</span>
        <div className="tg-aud" role="radiogroup" aria-label="Who it is for">
          <label className={audience === "everyone" ? "on" : ""}>
            <input type="radio" name="audience" value="everyone" checked={audience === "everyone"} onChange={() => setAudience("everyone")} />
            {level ? `Every tester who tests ${level} (${reach})` : "Every tester"}
          </label>
          <label className={audience === "chosen" ? "on" : ""}>
            <input type="radio" name="audience" value="chosen" checked={audience === "chosen"} onChange={() => setAudience("chosen")} />
            Chosen testers
          </label>
        </div>
      </div>
      {audience === "chosen" ? (
        testers.length ? (
          <div className="tg-people">
            {testers.map((p) => (
              <label key={p.id} className="check">
                <input type="checkbox" name="testers" value={p.id} defaultChecked={chosen.includes(p.id)} />
                <span>
                  <b>{p.full_name}</b>
                  {p.tests?.length ? <small>Tests {p.tests.join(", ")}</small> : null}
                </span>
              </label>
            ))}
          </div>
        ) : (
          <p className="muted small">Nobody is a tester yet. Add someone under Testers first.</p>
        )
      ) : null}

      <div className="tg-foot">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Saving" : task ? "Save the task" : "Create the task"}
        </button>
      </div>
    </form>
  );
}

export function ReviewForm({ runId, current }: { runId: string; current: string }) {
  const [state, action, pending] = useActionState<TaskState, FormData>(reviewRun, {});
  return (
    <form action={action} className="tg-review">
      <input type="hidden" name="run_id" value={runId} />
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done === "accepted" ? <div className="flag ok">Accepted. The tester has been told.</div> : null}
      {state.done === "needs_more" ? <div className="flag ok">Sent back. The tester has been told what you need.</div> : null}
      <label className="field">
        <span>Note to the tester</span>
        <textarea name="note" rows={3} placeholder="What was useful, or what is missing" />
        <span className="hint">Needed when you ask for more.</span>
      </label>
      <div className="tg-foot">
        <button className="btn btn-ghost" type="submit" name="decision" value="needs_more" disabled={pending}>
          Ask for more
        </button>
        <button className="btn btn-primary" type="submit" name="decision" value="accepted" disabled={pending}>
          {current === "accepted" ? "Accept again" : "Accept"}
        </button>
      </div>
    </form>
  );
}

// Making somebody a tester from here, without going to their page.
export function AddTesterForm({ people }: { people: Person[] }) {
  const [state, action, pending] = useActionState<GlobalState, FormData>(assignRole, {});
  return (
    <form action={action} className="tg-add">
      <input type="hidden" name="role" value="tester" />
      <label className="field">
        <span>Make a member a tester</span>
        <select name="profile_id" defaultValue={people[0]?.id}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </select>
      </label>
      <button className="btn btn-primary" type="submit" disabled={pending || !people.length}>
        {pending ? "Adding" : "Add as a tester"}
      </button>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Added. They will see Testing in their menu.</div> : null}
    </form>
  );
}

// Adding a walkthrough video to the top of a level on the Testing page.
// The files go straight from the browser to private storage, then the
// form records where they are.
export function WalkthroughForm() {
  const [state, action, pending] = useActionState<TaskState, FormData>(addWalkthrough, {});
  const [video, setVideo] = useState<{ path: string; name: string } | null>(null);
  const [captions, setCaptions] = useState<{ path: string; name: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(e: React.ChangeEvent<HTMLInputElement>, kind: "video" | "captions") {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(kind === "video" ? "Uploading the video. A large one can take a few minutes." : "Uploading the captions.");
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
      const path = `${kind}/${Date.now()}-${safe}`;
      const contentType = kind === "video" ? "video/mp4" : "text/vtt";
      const { error: up } = await createClient().storage.from("walkthroughs").upload(path, file, { contentType, upsert: false });
      if (up) throw up;
      (kind === "video" ? setVideo : setCaptions)({ path, name: file.name });
    } catch {
      e.target.value = "";
      setError(
        kind === "video"
          ? "The video did not upload. It needs to be an MP4, and under the size limit of your storage plan."
          : "The captions did not upload. They need to be a WebVTT file, ending in .vtt."
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <form action={action} className="stack">
      <div className="g2">
        <label className="field">
          <span>Section</span>
          <select name="level" defaultValue="Member" required>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <small>It is pinned to the top of this section for testers.</small>
        </label>
        <label className="field">
          <span>Minutes</span>
          <input name="minutes" type="number" min={1} max={600} inputMode="numeric" />
        </label>
      </div>
      <label className="field">
        <span>Title</span>
        <input name="title" required minLength={3} placeholder="Walkthrough: the Member space" />
      </label>
      <label className="field">
        <span>Video file</span>
        <input type="file" accept="video/mp4" onChange={(e) => upload(e, "video")} disabled={!!busy} />
        <small>{video ? `Uploaded: ${video.name}` : "An MP4 file."}</small>
      </label>
      <label className="field">
        <span>Captions, optional</span>
        <input type="file" accept=".vtt,text/vtt" onChange={(e) => upload(e, "captions")} disabled={!!busy} />
        <small>{captions ? `Uploaded: ${captions.name}` : "A WebVTT file (.vtt), shown under the video."}</small>
      </label>
      <input type="hidden" name="video_path" value={video?.path ?? ""} />
      <input type="hidden" name="captions_path" value={captions?.path ?? ""} />
      {busy ? <p className="muted small">{busy}</p> : null}
      {error ? <div className="flag hold">{error}</div> : null}
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">{state.done}</div> : null}
      <div>
        <button className="btn btn-primary" disabled={pending || !!busy || !video}>
          {pending ? "Pinning" : "Pin the video"}
        </button>
      </div>
    </form>
  );
}
