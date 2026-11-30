"use client";

import { useEffect, useMemo, useState } from "react";
import { PbRender } from "./render";
import { PbIcon } from "./icons";
import { Toggle } from "./fields";
import { FieldControl, ImageField, type FieldCtx } from "./fields";
import { SECTIONS, PAGES, type Starter } from "@/lib/pb/templates";
import { widget } from "@/lib/pb/widgets";
import { isContainer, type PbDoc, type PbNode, type Device } from "@/lib/pb/types";
import {
  listRevisions,
  revisionDoc,
  listTemplates,
  deleteTemplate,
  savePageSettings,
  type Revision,
  type SavedTemplate,
} from "@/app/builder/actions";

export const nameOf = (n: PbNode) => {
  const custom = typeof n.props?._name === "string" ? (n.props._name as string) : "";
  if (custom) return custom;
  const spec = widget(n.type);
  if (n.type === "container") return n.kids?.some(isContainer) && (n.style?.d?.dir === "row") ? "Columns" : "Container";
  return spec?.label ?? n.type;
};

const excerpt = (n: PbNode) => {
  const p = n.props ?? {};
  const t = [p.text, p.label, p.title, p.number].find((x) => typeof x === "string" && x) as string | undefined;
  return t ? t.replace(/\s+/g, " ").slice(0, 34) : "";
};

// ------------------------------------------------------------------ navigator

export function Navigator({
  nodes,
  sel,
  device,
  onSelect,
  onHover,
  onDragStart,
  onDropAt,
  onClose,
}: {
  nodes: PbNode[];
  sel: string | null;
  device: Device;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onDragStart: (id: string) => void;
  onDropAt: (target: { id: string; where: "before" | "after" | "inside" }) => void;
  onClose: () => void;
}) {
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const [over, setOver] = useState<{ id: string; where: "before" | "after" | "inside" } | null>(null);

  const rowOf = (n: PbNode, depth: number): React.ReactNode => {
    const kids = n.kids ?? [];
    const open = !shut[n.id];
    const hidden = n.style?.[device]?.hide === "1";
    return (
      <li key={n.id}>
        <div
          className={`pbn-row${sel === n.id ? " on" : ""}${over?.id === n.id ? ` drop-${over.where}` : ""}${hidden ? " hid" : ""}`}
          style={{ paddingLeft: 8 + depth * 14 }}
          draggable
          onDragStart={(e) => {
            e.stopPropagation();
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", n.id);
            onDragStart(n.id);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const r = e.currentTarget.getBoundingClientRect();
            const y = (e.clientY - r.top) / r.height;
            const where = isContainer(n) && y > 0.28 && y < 0.72 ? "inside" : y < 0.5 ? "before" : "after";
            setOver({ id: n.id, where });
          }}
          onDragLeave={() => setOver(null)}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (over) onDropAt(over);
            setOver(null);
          }}
          onClick={() => onSelect(n.id)}
          onMouseEnter={() => onHover(n.id)}
          onMouseLeave={() => onHover(null)}
        >
          {kids.length ? (
            <button
              type="button"
              className="pbn-tog"
              aria-label={open ? "Fold" : "Unfold"}
              onClick={(e) => {
                e.stopPropagation();
                setShut((s) => ({ ...s, [n.id]: open }));
              }}
            >
              <PbIcon name={open ? "down" : "chev"} size={13} />
            </button>
          ) : (
            <span className="pbn-tog" />
          )}
          <PbIcon name={widget(n.type)?.icon ?? "box"} size={15} />
          <b>{nameOf(n)}</b>
          {excerpt(n) ? <small>{excerpt(n)}</small> : null}
          {hidden ? <PbIcon name="eye" size={13} /> : null}
        </div>
        {kids.length && open ? <ul>{kids.map((k) => rowOf(k, depth + 1))}</ul> : null}
      </li>
    );
  };

  return (
    <aside className="pbe-nav" aria-label="Navigator">
      <div className="pbe-nav-h">
        <b>Navigator</b>
        <button type="button" onClick={onClose} aria-label="Close the navigator">
          <PbIcon name="x" size={16} />
        </button>
      </div>
      <p className="pbe-nav-hint">Click to select. Drag to move, onto the middle of a container to put it inside.</p>
      {nodes.length ? <ul className="pbn">{nodes.map((n) => rowOf(n, 0))}</ul> : <p className="pbe-nav-hint">The page is empty.</p>}
    </aside>
  );
}

// ------------------------------------------------------------------ library

function Thumb({ doc }: { doc: PbDoc }) {
  return (
    <div className="pbl-thumb" aria-hidden="true">
      <div className="pbl-thumb-in">
        <PbRender doc={doc} data={{}} editing />
      </div>
    </div>
  );
}

export function Library({
  onInsert,
  onReplace,
  onClose,
}: {
  onInsert: (doc: PbDoc) => void;
  onReplace: (doc: PbDoc) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"sections" | "pages" | "saved">("sections");
  const [saved, setSaved] = useState<SavedTemplate[] | null>(null);
  const [q, setQ] = useState("");
  const docs = useMemo(() => {
    const m = new Map<string, PbDoc>();
    [...SECTIONS, ...PAGES].forEach((s) => m.set(s.key, s.make()));
    return m;
  }, []);

  useEffect(() => {
    if (tab !== "saved" || saved) return;
    let live = true;
    listTemplates().then((t) => live && setSaved(t));
    return () => {
      live = false;
    };
  }, [tab, saved]);

  const list: Starter[] = tab === "sections" ? SECTIONS : PAGES;
  const groups = [...new Set(list.map((s) => s.group))];
  const match = (name: string) => !q || name.toLowerCase().includes(q.toLowerCase());

  return (
    <div className="pbl-back" role="dialog" aria-modal="true" aria-label="Templates" onClick={onClose}>
      <div className="pbl" onClick={(e) => e.stopPropagation()}>
        <div className="pbl-h">
          <div className="pbl-tabs">
            {(
              [
                ["sections", "Sections"],
                ["pages", "Whole pages"],
                ["saved", "Saved by the team"],
              ] as const
            ).map(([k, l]) => (
              <button type="button" key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
                {l}
              </button>
            ))}
          </div>
          <input className="pbf-in pbl-q" placeholder="Search templates" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="button" className="pbl-x" onClick={onClose} aria-label="Close">
            <PbIcon name="x" size={18} />
          </button>
        </div>
        <div className="pbl-b">
          {tab === "saved" ? (
            saved === null ? (
              <p className="pbl-none">Loading</p>
            ) : saved.filter((s) => match(s.name)).length ? (
              <div className="pbl-g">
                {saved
                  .filter((s) => match(s.name))
                  .map((s) => (
                    <div className="pbl-card" key={s.id}>
                      <Thumb doc={s.doc} />
                      <div className="pbl-card-f">
                        <span>
                          <b>{s.name}</b>
                          <small>{s.kind === "page" ? "A whole page" : "A section"}</small>
                        </span>
                        <span className="pbl-acts">
                          <button
                            type="button"
                            className="pbf-btn pbf-btn-quiet"
                            onClick={async () => {
                              const r = await deleteTemplate(s.id);
                              if (r.ok) setSaved((all) => (all ?? []).filter((x) => x.id !== s.id));
                            }}
                          >
                            Delete
                          </button>
                          {s.kind === "page" ? (
                            <button type="button" className="pbf-btn" onClick={() => onReplace(s.doc)}>
                              Replace the page
                            </button>
                          ) : null}
                          <button type="button" className="pbe-btn pbe-btn-dark pbe-btn-sm" onClick={() => onInsert(s.doc)}>
                            Insert
                          </button>
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="pbl-none">
                Nothing saved yet. Select a section on the page and choose <b>Save as a template</b> in its toolbar, or save the whole page from Page settings.
              </p>
            )
          ) : (
            groups.map((g) => {
              const inGroup = list.filter((s) => s.group === g && match(s.name));
              if (!inGroup.length) return null;
              return (
                <section key={g} className="pbl-sec">
                  {tab === "sections" ? <h3>{g}</h3> : null}
                  <div className="pbl-g">
                    {inGroup.map((s) => (
                      <div className="pbl-card" key={s.key}>
                        <Thumb doc={docs.get(s.key)!} />
                        <div className="pbl-card-f">
                          <b>{s.name}</b>
                          <span className="pbl-acts">
                            {s.kind === "page" ? (
                              <button type="button" className="pbf-btn" onClick={() => onReplace(s.make())}>
                                Replace the page
                              </button>
                            ) : null}
                            <button type="button" className="pbe-btn pbe-btn-dark pbe-btn-sm" onClick={() => onInsert(s.make())}>
                              {s.kind === "page" ? "Add to the page" : "Insert"}
                            </button>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ history

const KIND_WORD: Record<string, string> = {
  saved: "Saved",
  published: "Published",
  scheduled: "Scheduled",
  restored: "Restored",
  unpublished: "Taken off the site",
};

export function History({ slug, onLoad }: { slug: string; onLoad: (doc: PbDoc, label: string) => void }) {
  const [rows, setRows] = useState<Revision[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    listRevisions(slug).then((r) => live && setRows(r));
    return () => {
      live = false;
    };
  }, [slug]);
  const when = (iso: string) =>
    new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="pbe-hist">
      <p className="pbe-note">Every save and every publish is kept. Loading one puts it on the canvas; nothing changes on the site until you publish.</p>
      {rows === null ? <p className="pbe-note">Loading</p> : null}
      {rows && !rows.length ? <p className="pbe-note">Nothing saved yet. The first save will appear here.</p> : null}
      <ol className="pbe-hist-l">
        {(rows ?? []).map((r) => (
          <li key={r.id} className={`k-${r.kind}`}>
            <span className="pbe-hist-dot" />
            <span className="pbe-hist-t">
              <b>{KIND_WORD[r.kind] ?? r.kind}</b>
              <small>
                {when(r.created_at)}
                {r.who ? `, ${r.who}` : ""}
              </small>
            </span>
            <button
              type="button"
              className="pbf-btn"
              disabled={busy === r.id}
              onClick={async () => {
                setBusy(r.id);
                const doc = await revisionDoc(r.id);
                setBusy(null);
                if (doc) onLoad(doc, `${KIND_WORD[r.kind] ?? r.kind}, ${when(r.created_at)}`);
              }}
            >
              {busy === r.id ? "Loading" : "Load"}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ------------------------------------------------------------------ page settings

export type SearchInfo = { title: string; path: string; search_title: string; search_description: string; share_image: string; noindex: boolean };

export function PageSettingsPanel({
  slug,
  kind,
  builtin,
  info,
  doc,
  onDoc,
  onSaved,
  onSaveTemplate,
  onDuplicate,
  onDelete,
  ctx,
}: {
  slug: string;
  kind: string;
  builtin: boolean;
  info: SearchInfo;
  doc: PbDoc;
  onDoc: (doc: PbDoc) => void;
  onSaved: (info: SearchInfo, note: string) => void;
  onSaveTemplate: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  ctx: FieldCtx;
}) {
  const [f, setF] = useState<SearchInfo>(info);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);
  const set = (k: keyof SearchInfo, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const settings = doc.settings ?? {};
  const setting = (k: string, v: unknown) => onDoc({ ...doc, settings: { ...settings, [k]: v } });
  const isPage = kind === "page";

  return (
    <div className="pbe-page">
      <section className="pbe-grp">
        <h3>The page</h3>
        <FieldControl field={{ key: "title", label: "Name", kind: "text" }} value={f.title} ctx={ctx} onChange={(v) => set("title", String(v))} />
        {isPage ? (
          builtin ? (
            <div className="pbf">
              <span className="pbf-l">Address</span>
              <code className="pbe-code">{f.path}</code>
              <span className="pbf-h">This page is part of the site, so its address stays.</span>
            </div>
          ) : (
            <FieldControl field={{ key: "path", label: "Address", kind: "text", hint: "Small letters, numbers and hyphens, such as /about-us." }} value={f.path} ctx={ctx} onChange={(v) => set("path", String(v))} />
          )
        ) : null}
      </section>

      {isPage ? (
        <section className="pbe-grp">
          <h3>Search engines and sharing</h3>
          <FieldControl field={{ key: "st", label: "Title in search results", kind: "text", hint: "About 60 characters. Leave empty to use the name." }} value={f.search_title} ctx={ctx} onChange={(v) => set("search_title", String(v))} />
          <FieldControl field={{ key: "sd", label: "Description in search results", kind: "textarea", hint: "About 155 characters." }} value={f.search_description} ctx={ctx} onChange={(v) => set("search_description", String(v))} />
          <div className="pbf">
            <span className="pbf-l">Picture when shared on WhatsApp or LinkedIn</span>
            <ImageField value={f.share_image} onChange={(v) => set("share_image", v)} />
          </div>
          <div className="pbf">
            <Toggle value={f.noindex} onChange={(v) => set("noindex", v)} label="Keep this page out of search engines" />
          </div>
          <div className="pbe-serp" aria-label="How it may look in search results">
            <small>{`expatpreneur.vercel.app${f.path === "/" ? "" : f.path}`}</small>
            <b>{f.search_title || f.title}</b>
            <span>{f.search_description || "Add a description so people know what they will find."}</span>
          </div>
        </section>
      ) : null}

      {error ? <div className="pbe-err">{error}</div> : null}
      <button
        type="button"
        className="pbe-btn pbe-btn-dark"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          const r = await savePageSettings(slug, f);
          setBusy(false);
          if (r.error) setError(r.error);
          else {
            const next = { ...f, path: r.path ?? f.path };
            setF(next);
            onSaved(next, "Page settings saved.");
          }
        }}
      >
        {busy ? "Saving" : "Save these settings"}
      </button>

      <section className="pbe-grp">
        <h3>{kind === "header" ? "The header" : kind === "footer" ? "The footer" : "Around the page"}</h3>
        <p className="pbe-note">These are saved with the page, when you save or publish it.</p>
        {isPage ? (
          <>
            <div className="pbf">
              <Toggle value={Boolean(settings.hideHeader)} onChange={(v) => setting("hideHeader", v)} label="Hide the site header on this page" />
            </div>
            <div className="pbf">
              <Toggle value={Boolean(settings.hideFooter)} onChange={(v) => setting("hideFooter", v)} label="Hide the site footer on this page" />
            </div>
          </>
        ) : null}
        {kind === "header" ? (
          <div className="pbf">
            <Toggle value={settings.sticky !== false} onChange={(v) => setting("sticky", v)} label="Stay at the top while scrolling" />
          </div>
        ) : null}
        <FieldControl
          field={{ key: "bg", label: "Page background colour", kind: "text", placeholder: "#FFFFFF", hint: "Sections with their own background keep it." }}
          value={settings.background ?? ""}
          ctx={ctx}
          onChange={(v) => setting("background", String(v))}
        />
      </section>

      <section className="pbe-grp">
        <h3>More</h3>
        <div className="pbe-more">
          <button type="button" className="pbf-btn" onClick={onSaveTemplate}>
            <PbIcon name="save" size={15} /> Save the page as a template
          </button>
          {isPage ? (
            <button type="button" className="pbf-btn" onClick={onDuplicate}>
              <PbIcon name="copy" size={15} /> Make a copy of this page
            </button>
          ) : null}
          {isPage && !builtin ? (
            sure ? (
              <span className="pbe-sure">
                Delete it for good?
                <button type="button" className="pbf-btn pbf-btn-danger" onClick={onDelete}>
                  Yes, delete
                </button>
                <button type="button" className="pbf-btn" onClick={() => setSure(false)}>
                  Keep it
                </button>
              </span>
            ) : (
              <button type="button" className="pbf-btn pbf-btn-danger" onClick={() => setSure(true)}>
                <PbIcon name="trash" size={15} /> Delete this page
              </button>
            )
          ) : null}
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ small dialog

export function AskName({ title, onDone, onCancel }: { title: string; onDone: (name: string) => void; onCancel: () => void }) {
  const [v, setV] = useState("");
  return (
    <div className="pbl-back" role="dialog" aria-modal="true" aria-label={title} onClick={onCancel}>
      <form
        className="pbe-ask"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (v.trim()) onDone(v.trim());
        }}
      >
        <b>{title}</b>
        <input className="pbf-in" autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder="For example: Dubai launch opening" />
        <div className="pbe-ask-f">
          <button type="button" className="pbf-btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="pbe-btn pbe-btn-dark pbe-btn-sm" disabled={!v.trim()}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
