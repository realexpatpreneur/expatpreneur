"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPage } from "@/app/builder/actions";

type Choice = [string, string];

// A new page: a name, an address, and what it starts with.
export function NewPage({ starters, saved, copies }: { starters: Choice[]; saved: Choice[]; copies: Choice[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [path, setPath] = useState("");
  const [touched, setTouched] = useState(false);
  const [from, setFrom] = useState("blank");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const auto = `/${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
  const shown = touched ? path : title ? auto : "";

  return (
    <form
      className="pg-new"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const r = await createPage({ title, path: shown, from });
        if (r.error) {
          setBusy(false);
          return setError(r.error);
        }
        router.push(`/builder/${r.slug}`);
      }}
    >
      <label className="field">
        <span>Name</span>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="About us" />
      </label>
      <label className="field">
        <span>Address</span>
        <input
          value={shown}
          onChange={(e) => {
            setTouched(true);
            setPath(e.target.value);
          }}
          placeholder="/about-us"
        />
        <span className="hint">Small letters, numbers and hyphens.</span>
      </label>
      <label className="field">
        <span>Start with</span>
        <select value={from} onChange={(e) => setFrom(e.target.value)}>
          <option value="blank">An empty page</option>
          <optgroup label="Ready made pages">
            {starters.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </optgroup>
          {saved.length ? (
            <optgroup label="Saved by the team">
              {saved.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </optgroup>
          ) : null}
          <optgroup label="A copy of">
            {copies.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      {error ? <div className="flag hold">{error}</div> : null}
      <button className="btn btn-primary" type="submit" disabled={busy || !title.trim()}>
        {busy ? "Creating" : "Create and open the builder"}
      </button>
    </form>
  );
}
