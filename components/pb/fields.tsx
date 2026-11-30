"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { RichText } from "@/components/rich-text";
import { COLOURS } from "@/lib/pb/styles";
import type { Field, StyleField } from "@/lib/pb/widgets";
import { PbIcon, ICON_CHOICES } from "./icons";

// The controls in the builder's panel. Every one shows its value and
// hands back a new one; none of them keeps the page's state.

export type FieldCtx = {
  menus: [string, string][];
  villages: { slug: string; name: string }[];
  links: [string, string][];
};

const str = (v: unknown) => (typeof v === "string" ? v : v === undefined || v === null ? "" : String(v));

function Row({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`pbf${wide ? " pbf-wide" : ""}`}>
      <span className="pbf-l">{label}</span>
      <div className="pbf-c">{children}</div>
      {hint ? <span className="pbf-h">{hint}</span> : null}
    </div>
  );
}

export function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="pbf-seg" role="radiogroup">
      {options.map(([v, l]) => (
        <button type="button" key={v} role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="pbf-tog">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span className="pbf-tog-ui" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

// ------------------------------------------------------------------ pictures

function Library({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [items, setItems] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const folder = `${auth.user.id}/pages`;
      const { data } = await supabase.storage.from("covers").list(folder, { limit: 60, sortBy: { column: "created_at", order: "desc" } });
      const urls = (data ?? [])
        .filter((f) => /\.(jpe?g|png|webp|gif|svg)$/i.test(f.name))
        .map((f) => supabase.storage.from("covers").getPublicUrl(`${folder}/${f.name}`).data.publicUrl);
      if (live) setItems(urls);
    })();
    return () => {
      live = false;
    };
  }, []);
  const site = ["/brand/members.jpg", "/brand/table.jpg", "/brand/cafe.jpg", "/brand/invite.jpg", "/brand/founder.jpg", "/brand/face-a.jpg", "/brand/face-b.jpg", "/brand/face-c.jpg", "/brand/globe.png", "/brand/village.png", "/brand/circle.png"];
  return (
    <div className="pbf-lib">
      <div className="pbf-lib-h">
        <b>Your uploads</b>
        <button type="button" onClick={onClose} aria-label="Close">
          <PbIcon name="x" size={16} />
        </button>
      </div>
      {items === null ? <p className="pbf-h">Loading</p> : items.length ? null : <p className="pbf-h">Nothing uploaded from the builder yet.</p>}
      <div className="pbf-lib-g">
        {(items ?? []).map((u) => (
          <button type="button" key={u} onClick={() => onPick(u)}>
            <img src={u} alt="" />
          </button>
        ))}
      </div>
      <div className="pbf-lib-h">
        <b>The site&apos;s photographs</b>
      </div>
      <div className="pbf-lib-g">
        {site.map((u) => (
          <button type="button" key={u} onClick={() => onPick(u)}>
            <img src={u} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lib, setLib] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("big");
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("out");
      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${auth.user.id}/pages/${Date.now()}.${ext}`;
      const { error: up } = await supabase.storage.from("covers").upload(path, file, { cacheControl: "31536000", upsert: false });
      if (up) throw up;
      onChange(supabase.storage.from("covers").getPublicUrl(path).data.publicUrl);
    } catch {
      setError("That did not upload. Pictures only, under eight megabytes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pbf-img">
      <div
        className="pbf-img-drop"
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) e.preventDefault();
        }}
        onDrop={(e) => {
          const f = e.dataTransfer.files?.[0];
          if (f) {
            e.preventDefault();
            void upload(f);
          }
        }}
      >
        {value ? <img src={value} alt="" /> : <PbIcon name="image" size={22} />}
      </div>
      <div className="pbf-img-acts">
        <label className="pbf-btn">
          {busy ? "Uploading" : value ? "Replace" : "Upload"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </label>
        <button type="button" className="pbf-btn" onClick={() => setLib((v) => !v)}>
          Choose
        </button>
        {value ? (
          <button type="button" className="pbf-btn pbf-btn-quiet" onClick={() => onChange("")}>
            Remove
          </button>
        ) : null}
      </div>
      <input className="pbf-in" value={value} placeholder="or paste an address" onChange={(e) => onChange(e.target.value)} />
      {error ? <span className="pbf-err">{error}</span> : null}
      {lib ? (
        <Library
          onPick={(u) => {
            onChange(u);
            setLib(false);
          }}
          onClose={() => setLib(false)}
        />
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ icons

function IconField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pbf-icon">
      <button type="button" className="pbf-icon-now" onClick={() => setOpen((v) => !v)}>
        <PbIcon name={value || "sparkle"} size={20} />
        <span>{value || "Choose"}</span>
        <PbIcon name={open ? "up" : "down"} size={14} />
      </button>
      {open ? (
        <div className="pbf-icon-g">
          {ICON_CHOICES.map((n) => (
            <button
              type="button"
              key={n}
              title={n}
              className={n === value ? "on" : ""}
              onClick={() => {
                onChange(n);
                setOpen(false);
              }}
            >
              <PbIcon name={n} size={18} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ lists of items

function Items({ field, value, onChange, ctx }: { field: Field; value: unknown; onChange: (v: unknown) => void; ctx: FieldCtx }) {
  const items = (Array.isArray(value) ? value : []) as Record<string, unknown>[];
  const [open, setOpen] = useState<number | null>(null);
  const set = (next: Record<string, unknown>[]) => onChange(next);
  return (
    <div className="pbf-items">
      {items.map((it, i) => (
        <div className={`pbf-item${open === i ? " open" : ""}`} key={i}>
          <div className="pbf-item-h">
            <button type="button" className="pbf-item-t" onClick={() => setOpen(open === i ? null : i)}>
              <PbIcon name={open === i ? "down" : "chev"} size={14} />
              <span>{str(it[field.title ?? "title"]) || `Item ${i + 1}`}</span>
            </button>
            <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => set(items.map((x, j) => (j === i - 1 ? items[i] : j === i ? items[i - 1] : x)))}>
              <PbIcon name="up" size={14} />
            </button>
            <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => set(items.map((x, j) => (j === i + 1 ? items[i] : j === i ? items[i + 1] : x)))}>
              <PbIcon name="down" size={14} />
            </button>
            <button type="button" aria-label="Copy" onClick={() => set([...items.slice(0, i + 1), { ...it }, ...items.slice(i + 1)])}>
              <PbIcon name="copy" size={14} />
            </button>
            <button type="button" aria-label="Remove" onClick={() => set(items.filter((_, j) => j !== i))}>
              <PbIcon name="trash" size={14} />
            </button>
          </div>
          {open === i ? (
            <div className="pbf-item-b">
              {(field.fields ?? []).map((f) => (
                <FieldControl key={f.key} field={f} value={it[f.key]} ctx={ctx} onChange={(v) => set(items.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} idKey={`${i}`} />
              ))}
            </div>
          ) : null}
        </div>
      ))}
      <button
        type="button"
        className="pbf-add"
        onClick={() => {
          set([...items, { ...(field.blank ?? {}) }]);
          setOpen(items.length);
        }}
      >
        <PbIcon name="plus" size={15} /> Add one
      </button>
    </div>
  );
}

// ------------------------------------------------------------------ one setting

export function FieldControl({
  field,
  value,
  onChange,
  ctx,
  idKey = "",
}: {
  field: Field;
  value: unknown;
  onChange: (v: unknown) => void;
  ctx: FieldCtx;
  idKey?: string;
}) {
  const v = str(value);
  switch (field.kind) {
    case "text":
      return (
        <Row label={field.label} hint={field.hint}>
          <input className="pbf-in" value={v} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
        </Row>
      );
    case "textarea":
      return (
        <Row label={field.label} hint={field.hint}>
          <textarea className="pbf-in" rows={3} value={v} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
        </Row>
      );
    case "rich":
      return (
        <Row label={field.label} hint={field.hint} wide>
          <RichText key={idKey} name={`pb-${field.key}`} defaultValue={v} rows={6} onChange={(x) => onChange(x)} />
        </Row>
      );
    case "number":
      return (
        <Row label={field.label} hint={field.hint}>
          <input className="pbf-in pbf-num" type="number" value={v} onChange={(e) => onChange(e.target.value)} />
        </Row>
      );
    case "select":
      return (
        <Row label={field.label} hint={field.hint}>
          <select className="pbf-in" value={v} onChange={(e) => onChange(e.target.value)}>
            {(field.options ?? []).map(([o, l]) => (
              <option key={o} value={o}>
                {l}
              </option>
            ))}
          </select>
        </Row>
      );
    case "seg":
      return (
        <Row label={field.label} hint={field.hint}>
          <Seg value={v || (field.options?.[0]?.[0] ?? "")} options={field.options ?? []} onChange={onChange} />
        </Row>
      );
    case "toggle":
      return (
        <div className="pbf">
          <Toggle value={value === true || v === "1" || v === "true"} onChange={onChange} label={field.label} />
          {field.hint ? <span className="pbf-h">{field.hint}</span> : null}
        </div>
      );
    case "image":
      return (
        <Row label={field.label} hint={field.hint}>
          <ImageField value={v} onChange={onChange} />
        </Row>
      );
    case "link":
      return (
        <Row label={field.label} hint={field.hint ?? "A page on this site, such as /events, or a full address."}>
          <input className="pbf-in" list="pb-links" value={v} placeholder="No link" onChange={(e) => onChange(e.target.value)} />
        </Row>
      );
    case "icon":
      return (
        <Row label={field.label}>
          <IconField value={v} onChange={onChange} />
        </Row>
      );
    case "items":
      return (
        <Row label={field.label} wide>
          <Items field={field} value={value} onChange={onChange} ctx={ctx} />
        </Row>
      );
    case "menu":
      return (
        <Row label={field.label} hint="Menus are kept under Content, Menus.">
          <select className="pbf-in" value={v} onChange={(e) => onChange(e.target.value)}>
            {ctx.menus.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Row>
      );
    case "village":
      return (
        <Row label={field.label}>
          <select className="pbf-in" value={v} onChange={(e) => onChange(e.target.value)}>
            <option value="">Every Village</option>
            {ctx.villages.map((x) => (
              <option key={x.slug} value={x.slug}>
                {x.name}
              </option>
            ))}
          </select>
        </Row>
      );
    case "datetime":
      return (
        <Row label={field.label}>
          <input className="pbf-in" type="datetime-local" value={v} onChange={(e) => onChange(e.target.value)} />
        </Row>
      );
  }
  return null;
}

// ------------------------------------------------------------------ the Style tab

function Colour({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff";
  return (
    <div className="pbf-col">
      <div className="pbf-sw">
        {COLOURS.map(([c, name]) => (
          <button type="button" key={c} title={name} aria-label={name} className={value.toLowerCase() === c.toLowerCase() ? "on" : ""} style={{ background: c }} onClick={() => onChange(c)} />
        ))}
      </div>
      <div className="pbf-col-row">
        <input type="color" value={hex} onChange={(e) => onChange(e.target.value)} aria-label="Any colour" />
        <input className="pbf-in" value={value} placeholder="#0F1419 or rgba(...)" onChange={(e) => onChange(e.target.value)} />
        {value ? (
          <button type="button" className="pbf-btn pbf-btn-quiet" onClick={() => onChange("")}>
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}

function Unit({ value, units, onChange }: { value: string; units: string[]; onChange: (v: string) => void }) {
  const m = value.match(/^(-?[\d.]+)\s*([a-z%]*)$/i);
  const num = m ? m[1] : value === "" ? "" : value;
  const unit = m ? m[2] : units[0] ?? "px";
  const [u, setU] = useState(unit || units[0] || "");
  const shown = m ? unit : u;
  return (
    <div className="pbf-unit">
      <input
        className="pbf-in pbf-num"
        type="number"
        step="any"
        value={num}
        onChange={(e) => onChange(e.target.value === "" ? "" : `${e.target.value}${shown}`)}
      />
      {units.length > 1 || units[0] ? (
        <select
          className="pbf-in"
          value={shown}
          onChange={(e) => {
            setU(e.target.value);
            if (num !== "") onChange(`${num}${e.target.value}`);
          }}
        >
          {units.map((x) => (
            <option key={x} value={x}>
              {x || "none"}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );
}

function Spacing({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const parts = value ? value.split(/\s+/).map((x) => x.replace(/px$/, "")) : ["", "", "", ""];
  while (parts.length < 4) parts.push(parts[parts.length - 2] ?? parts[0] ?? "");
  const [linked, setLinked] = useState(false);
  const set = (i: number, x: string) => {
    const next = linked ? [x, x, x, x] : parts.map((p, j) => (j === i ? x : p));
    if (next.every((p) => p === "")) onChange("");
    else onChange(next.map((p) => `${Number(p) || 0}px`).join(" "));
  };
  return (
    <div className="pbf-sp">
      {["Top", "Right", "Bottom", "Left"].map((l, i) => (
        <label key={l}>
          <input className="pbf-in pbf-num" type="number" value={parts[i]} onChange={(e) => set(i, e.target.value)} />
          <span>{l}</span>
        </label>
      ))}
      <button type="button" className={`pbf-link${linked ? " on" : ""}`} title="Change all four together" aria-pressed={linked} onClick={() => setLinked((v) => !v)}>
        <PbIcon name="share" size={14} />
      </button>
    </div>
  );
}

export function StyleControl({
  field,
  value,
  inherited,
  onChange,
}: {
  field: StyleField;
  value: string;
  inherited?: string;
  onChange: (v: string) => void;
}) {
  const hint = !value && inherited ? `Now ${inherited}, from a wider screen` : undefined;
  let control: React.ReactNode = null;
  switch (field.kind) {
    case "colour":
      control = <Colour value={value} onChange={onChange} />;
      break;
    case "unit":
      control = <Unit value={value} units={field.units ?? ["px"]} onChange={onChange} />;
      break;
    case "seg":
      control = <Seg value={value} options={field.options ?? []} onChange={(v) => onChange(v === value ? "" : v)} />;
      break;
    case "select":
      control = (
        <select className="pbf-in" value={value} onChange={(e) => onChange(e.target.value)}>
          {(field.options ?? []).map(([o, l]) => (
            <option key={o} value={o}>
              {l}
            </option>
          ))}
        </select>
      );
      break;
    case "spacing":
      control = <Spacing value={value} onChange={onChange} />;
      break;
    case "image":
      control = <ImageField value={value} onChange={onChange} />;
      break;
    case "range":
      control = (
        <div className="pbf-range">
          <input type="range" min={0} max={100} value={value || "100"} onChange={(e) => onChange(e.target.value)} />
          <input className="pbf-in pbf-num" type="number" min={0} max={100} value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
      break;
    case "toggle":
      return (
        <div className="pbf">
          <Toggle value={value === "1"} onChange={(b) => onChange(b ? "1" : "")} label={field.label} />
        </div>
      );
  }
  return (
    <Row label={field.label} hint={hint}>
      {control}
    </Row>
  );
}
