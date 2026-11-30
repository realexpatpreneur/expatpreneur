"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PbRender } from "./render";
import { PbIcon } from "./icons";
import { FieldControl, StyleControl, type FieldCtx } from "./fields";
import { Navigator, Library, History, PageSettingsPanel, AskName, nameOf, type SearchInfo } from "./editor-parts";
import {
  WIDGETS,
  CATEGORIES,
  STYLE_GROUPS,
  ADVANCED_FIELDS,
  LAYOUTS,
  widget,
  make,
  section,
} from "@/lib/pb/widgets";
import {
  DEVICES,
  findNode,
  parentOf,
  pathTo,
  updateNode,
  removeNode,
  insertNode,
  moveNode,
  duplicateNode,
  cloneFresh,
  setStyle,
  styleAt,
  isContainer,
  walk,
  type Device,
  type PbDoc,
  type PbNode,
} from "@/lib/pb/types";
import type { PbData } from "@/lib/pb/data";
import {
  saveDraft,
  publishPage,
  schedulePage,
  cancelSchedule,
  unpublishPage,
  loadRows,
  saveTemplate,
  createPage,
  deletePage,
} from "@/app/builder/actions";

type At = { parent: string | null; index: number };
type Drag = { kind: "new"; type: string } | { kind: "move"; id: string } | { kind: "layout"; cols: number[] };
type Box = { top: number; left: number; width: number; height: number };
type Drop = At & { line: Box; inside?: boolean };

export type EditorProps = {
  slug: string;
  kind: "page" | "header" | "footer";
  builtin: boolean;
  status: "draft" | "live";
  publishAt: string | null;
  liveDoc: PbDoc | null;
  initial: PbDoc;
  initialData: PbData;
  info: SearchInfo;
  ctx: FieldCtx;
  savedAt: string | null;
};

const json = (d: PbDoc) => JSON.stringify(d);
const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

export function Editor(props: EditorProps) {
  const router = useRouter();
  const { slug, kind, builtin, ctx } = props;

  // ---------------------------------------------------------------- the page and its history
  const [doc, setDoc] = useState<PbDoc>(props.initial);
  const [past, setPast] = useState<PbDoc[]>([]);
  const [future, setFuture] = useState<PbDoc[]>([]);
  const lastKey = useRef<{ key: string; at: number } | null>(null);

  const change = useCallback(
    (next: PbDoc, mergeKey?: string) => {
      const now = Date.now();
      const merge = mergeKey && lastKey.current?.key === mergeKey && now - lastKey.current.at < 900;
      lastKey.current = mergeKey ? { key: mergeKey, at: now } : null;
      if (!merge) setPast((p) => [...p.slice(-79), doc]);
      setFuture([]);
      setDoc(next);
    },
    [doc]
  );
  const setNodes = (nodes: PbNode[], mergeKey?: string) => change({ ...doc, nodes }, mergeKey);

  function undo() {
    if (!past.length) return;
    setFuture((f) => [doc, ...f].slice(0, 80));
    setDoc(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
    lastKey.current = null;
    setRenderKey((k) => k + 1);
  }
  function redo() {
    if (!future.length) return;
    setPast((p) => [...p, doc]);
    setDoc(future[0]);
    setFuture((f) => f.slice(1));
    lastKey.current = null;
    setRenderKey((k) => k + 1);
  }

  // ---------------------------------------------------------------- what is chosen
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("d");
  const [mode, setMode] = useState<"add" | "edit" | "page" | "history">(props.initial.nodes.length ? "add" : "add");
  const [tab, setTab] = useState<"content" | "style" | "advanced">("content");
  const [addAt, setAddAt] = useState<At | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [library, setLibrary] = useState<At | null>(null);
  const [layouts, setLayouts] = useState<At | null>(null);
  const [asking, setAsking] = useState<null | { kind: "section" | "page"; doc: PbDoc }>(null);
  const [search, setSearch] = useState("");
  const [renderKey, setRenderKey] = useState(0);
  const [info, setInfo] = useState<SearchInfo>(props.info);

  const selected = sel ? findNode(doc.nodes, sel) : null;
  const selPath = sel ? pathTo(doc.nodes, sel) ?? [] : [];

  function choose(id: string | null, openEdit = true) {
    setSel(id);
    if (id && openEdit) {
      setMode("edit");
      setTab((t) => t);
    }
    if (!id && mode === "edit") setMode("add");
  }

  // ---------------------------------------------------------------- saving and publishing
  const [saved, setSaved] = useState(json(props.initial));
  const [liveJson, setLiveJson] = useState(props.liveDoc ? json(props.liveDoc) : "");
  const [status, setStatus] = useState(props.status);
  const [publishAt, setPublishAt] = useState(props.publishAt);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(props.savedAt);
  const [pubMenu, setPubMenu] = useState(false);
  const [when, setWhen] = useState("");
  const [sureOff, setSureOff] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const current = json(doc);
  const dirty = current !== saved;
  const unpublished = status === "live" && liveJson !== current;

  const say = (text: string, bad = false) => {
    setToast({ text, bad });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), bad ? 7000 : 3800);
  };

  async function save(asRevision = true, quiet = false) {
    setBusy("save");
    const snapshot = doc;
    const r = await saveDraft(slug, snapshot, asRevision);
    setBusy(null);
    if (r.error) return say(r.error, true);
    setSaved(json(snapshot));
    setSavedAt(r.at ?? new Date().toISOString());
    if (!quiet) say("Draft saved. Nothing on the site has changed.");
  }

  async function publish() {
    setPubMenu(false);
    setBusy("publish");
    const snapshot = doc;
    const r = await publishPage(slug, snapshot);
    setBusy(null);
    if (r.error) return say(r.error, true);
    setSaved(json(snapshot));
    setLiveJson(json(snapshot));
    setStatus("live");
    setPublishAt(null);
    setSavedAt(r.at ?? null);
    say(kind === "page" ? `Published. It is live at ${info.path}.` : `Published. The ${kind} is live on every page.`);
  }

  async function schedule() {
    if (!when) return say("Choose a date and time first.", true);
    setBusy("publish");
    const snapshot = doc;
    const r = await schedulePage(slug, snapshot, new Date(when).toISOString());
    setBusy(null);
    if (r.error) return say(r.error, true);
    setPubMenu(false);
    setSaved(json(snapshot));
    setPublishAt(r.at ?? null);
    say("Scheduled. It goes live by itself at that time.");
  }

  // Saved quietly every minute, without a revision, so nothing is lost.
  const autosave = useRef(save);
  const dirtyRef = useRef(dirty);
  const busyRef = useRef(busy);
  // The timer and the leave warning read the latest values through these.
  useEffect(() => {
    autosave.current = save;
    dirtyRef.current = dirty;
    busyRef.current = busy;
  });
  useEffect(() => {
    const t = window.setInterval(() => {
      if (dirtyRef.current && !busyRef.current) void autosave.current(false, true);
    }, 60_000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // ---------------------------------------------------------------- live rows for the canvas
  const [data, setData] = useState<PbData>(props.initialData);
  const fetched = useRef<Record<string, string>>({});
  useEffect(() => {
    // What the server rendered counts as fetched.
    walk(props.initial.nodes, (n) => {
      if (widget(n.type)?.live) fetched.current[n.id] = JSON.stringify(n.props);
    });
  }, [props.initial]);
  useEffect(() => {
    const stale: PbNode[] = [];
    walk(doc.nodes, (n) => {
      if (!widget(n.type)?.live) return;
      const sig = JSON.stringify(n.props);
      if (fetched.current[n.id] !== sig) stale.push(n);
    });
    if (!stale.length) return;
    const t = window.setTimeout(async () => {
      stale.forEach((n) => (fetched.current[n.id] = JSON.stringify(n.props)));
      try {
        const rows = await loadRows(stale.map((n) => ({ ...n, kids: undefined })));
        setData((d) => ({ ...d, ...rows }));
      } catch {
        // The canvas keeps its placeholders; the page itself is unaffected.
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [doc]);

  // ---------------------------------------------------------------- putting things on the page
  function defaultAt(forType: string): At {
    if (addAt) return addAt;
    if (selected && isContainer(selected) && forType !== "container") return { parent: selected.id, index: selected.kids?.length ?? 0 };
    if (selected) {
      const at = parentOf(doc.nodes, selected.id);
      if (at) return { parent: at.parent?.id ?? null, index: at.index + 1 };
    }
    return { parent: null, index: doc.nodes.length };
  }

  function place(nodes: PbNode[], at: At, node: PbNode): { nodes: PbNode[]; id: string } {
    // A widget on its own at the top of the page goes into a new section.
    if (at.parent === null && !isContainer(node)) {
      const s = section([100]);
      s.kids = [node];
      return { nodes: insertNode(nodes, null, at.index, s), id: node.id };
    }
    return { nodes: insertNode(nodes, at.parent, at.index, node), id: node.id };
  }

  function addWidget(type: string, at?: At) {
    const node = make(type);
    const where = at ?? defaultAt(type);
    const r = place(doc.nodes, where, node);
    setNodes(r.nodes);
    setAddAt(null);
    setSel(r.id);
    setMode("edit");
    setTab("content");
  }

  function addLayout(colsList: number[], at: At) {
    let node = section(colsList);
    if (at.parent !== null) {
      node = { ...node, props: { ...node.props, width: "full", tag: "div" }, style: { d: { ...(node.style?.d ?? {}), pad: "" }, m: { dir: node.style?.m?.dir ?? "" } } };
    }
    setNodes(insertNode(doc.nodes, at.parent, at.index, node));
    setLayouts(null);
    setSel(node.kids?.[0]?.id ?? node.id);
    setAddAt(node.kids?.length ? { parent: node.kids[0].id, index: 0 } : { parent: node.id, index: 0 });
    setMode("add");
  }

  function insertDoc(tpl: PbDoc, at: At) {
    let nodes = doc.nodes;
    let i = at.index;
    let first: string | null = null;
    for (const n of tpl.nodes) {
      const copy = cloneFresh(n);
      first ??= copy.id;
      nodes = insertNode(nodes, at.parent, i, at.parent === null ? copy : { ...copy, props: { ...copy.props, width: "full", tag: "div" } });
      i += 1;
    }
    setNodes(nodes);
    setLibrary(null);
    if (first) {
      setSel(first);
      setMode("edit");
    }
    say("Added. Click anything in it to change it.");
  }

  function removeSel(id = sel) {
    if (!id) return;
    setNodes(removeNode(doc.nodes, id));
    setSel(null);
    setMode("add");
  }

  function duplicateSel(id = sel) {
    if (!id) return;
    const r = duplicateNode(doc.nodes, id);
    setNodes(r.nodes);
    if (r.copy) setSel(r.copy);
  }

  function nudge(id: string, by: -1 | 1) {
    const at = parentOf(doc.nodes, id);
    if (!at) return;
    const siblings = at.parent ? at.parent.kids ?? [] : doc.nodes;
    const to = at.index + by;
    if (to < 0 || to >= siblings.length) return;
    setNodes(moveNode(doc.nodes, id, at.parent?.id ?? null, by > 0 ? to + 1 : to));
  }

  // Copy and paste, kept in the browser so it works between pages.
  function copySel(id = sel) {
    const n = id ? findNode(doc.nodes, id) : null;
    if (!n) return;
    try {
      window.localStorage.setItem("pb-clip", JSON.stringify(n));
      say(`${nameOf(n)} copied. Select a place and paste it with Ctrl and V.`);
    } catch {
      say("The browser would not keep the copy.", true);
    }
  }
  function paste() {
    let n: PbNode | null = null;
    try {
      n = JSON.parse(window.localStorage.getItem("pb-clip") ?? "null");
    } catch {
      n = null;
    }
    if (!n || typeof n !== "object" || !n.type) return say("There is nothing copied yet.", true);
    const node = cloneFresh(n);
    const r = place(doc.nodes, defaultAt(node.type), node);
    setNodes(r.nodes);
    setSel(r.id);
  }

  // ---------------------------------------------------------------- the canvas
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [boxes, setBoxes] = useState<{ hover?: Box; sel?: Box }>({});
  const [drop, setDrop] = useState<Drop | null>(null);
  const [tick, setTick] = useState(0);

  const rectOf = useCallback((el: Element | null): Box | undefined => {
    if (!el || !frame.current) return undefined;
    const r = el.getBoundingClientRect();
    const f = frame.current.getBoundingClientRect();
    return { top: r.top - f.top, left: r.left - f.left, width: r.width, height: r.height };
  }, []);
  const elOf = useCallback((id: string | null) => (id && frame.current ? frame.current.querySelector(`[data-pb="${id}"]`) : null), []);

  // Measuring the page after it is drawn is what places the outlines.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBoxes({ hover: hover && hover !== sel ? rectOf(elOf(hover)) : undefined, sel: rectOf(elOf(sel)) });
  }, [hover, sel, doc, data, device, renderKey, tick, rectOf, elOf]);

  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    const ro = new ResizeObserver(() => setTick((t) => t + 1));
    ro.observe(f);
    const onLoad = () => setTick((t) => t + 1);
    f.addEventListener("load", onLoad, true);
    window.addEventListener("resize", onLoad);
    return () => {
      ro.disconnect();
      f.removeEventListener("load", onLoad, true);
      window.removeEventListener("resize", onLoad);
    };
  }, []);

  // Scroll a newly chosen node into view.
  useEffect(() => {
    const el = elOf(sel);
    if (el && "scrollIntoView" in el) {
      const r = el.getBoundingClientRect();
      if (r.top < 60 || r.top > window.innerHeight - 80) el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [sel, elOf]);

  function dropTarget(x: number, y: number): Drop | null {
    const f = frame.current;
    if (!f) return null;
    const hit = document.elementFromPoint(x, y) as HTMLElement | null;
    if (!hit || !f.contains(hit)) return null;
    const moving = drag.current?.kind === "move" ? drag.current.id : null;

    const empty = hit.closest("[data-pb-empty]") as HTMLElement | null;
    if (empty) {
      const id = empty.dataset.pbEmpty!;
      if (moving && findNode(doc.nodes, moving) && findNode([findNode(doc.nodes, moving)!], id)) return null;
      const r = rectOf(empty)!;
      return { parent: id, index: 0, line: r, inside: true };
    }
    if (hit.closest(".pbe-addsec")) {
      const r = rectOf(hit.closest(".pbe-addsec"))!;
      return { parent: null, index: doc.nodes.length, line: { top: r.top - 2, left: r.left, width: r.width, height: 4 } };
    }
    let el = hit.closest("[data-pb]") as HTMLElement | null;
    if (!el) return null;
    if (moving) {
      const mine = elOf(moving);
      if (mine && mine.contains(el)) el = mine as HTMLElement;
    }
    const id = el.dataset.pb!;
    const node = findNode(doc.nodes, id);
    if (!node) return null;

    const lineFor = (child: HTMLElement, after: boolean, rowDir: boolean): Box => {
      const r = rectOf(child)!;
      return rowDir
        ? { top: r.top, left: after ? r.left + r.width - 2 : r.left - 2, width: 4, height: r.height }
        : { top: after ? r.top + r.height - 2 : r.top - 2, left: r.left, width: r.width, height: 4 };
    };
    const dirOf = (container: HTMLElement | null) => {
      const inner = container?.querySelector(":scope > .pb-in") as HTMLElement | null;
      return inner ? getComputedStyle(inner).flexDirection.startsWith("row") : false;
    };

    if (isContainer(node) && node.id !== moving) {
      const r = el.getBoundingClientRect();
      const at = parentOf(doc.nodes, id)!;
      const parentEl = at.parent ? (elOf(at.parent.id) as HTMLElement | null) : null;
      const parentRow = dirOf(parentEl);
      // Near the edge of a container: next to it rather than inside.
      const edge = 10;
      const nearStart = parentRow ? x - r.left < edge : y - r.top < edge;
      const nearEnd = parentRow ? r.right - x < edge : r.bottom - y < edge;
      if (nearStart || nearEnd) return { parent: at.parent?.id ?? null, index: at.index + (nearEnd ? 1 : 0), line: lineFor(el, nearEnd, parentRow) };
      const kids = node.kids ?? [];
      if (!kids.length) return { parent: id, index: 0, line: rectOf(el)!, inside: true };
      const rowDir = dirOf(el);
      let best = 0;
      let bestD = Infinity;
      kids.forEach((k, i) => {
        const kr = elOf(k.id)?.getBoundingClientRect();
        if (!kr) return;
        const cx = kr.left + kr.width / 2;
        const cy = kr.top + kr.height / 2;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      const kidEl = elOf(kids[best].id) as HTMLElement;
      const kr = kidEl.getBoundingClientRect();
      const after = rowDir ? x > kr.left + kr.width / 2 : y > kr.top + kr.height / 2;
      return { parent: id, index: best + (after ? 1 : 0), line: lineFor(kidEl, after, rowDir) };
    }

    const at = parentOf(doc.nodes, id);
    if (!at) return null;
    const parentEl = at.parent ? (elOf(at.parent.id) as HTMLElement | null) : null;
    const rowDir = at.parent ? dirOf(parentEl) : false;
    const r = el.getBoundingClientRect();
    const after = rowDir ? x > r.left + r.width / 2 : y > r.top + r.height / 2;
    return { parent: at.parent?.id ?? null, index: at.index + (after ? 1 : 0), line: lineFor(el, after, rowDir) };
  }

  function onDrop() {
    const d = drag.current;
    const target = drop;
    drag.current = null;
    setDrop(null);
    if (!d || !target) return;
    const at: At = { parent: target.parent, index: target.index };
    if (d.kind === "new") addWidget(d.type, at);
    else if (d.kind === "layout") addLayout(d.cols, at);
    else if (d.kind === "move") {
      const node = findNode(doc.nodes, d.id);
      if (!node) return;
      if (at.parent === null && !isContainer(node)) {
        const s = section([100]);
        s.kids = [node];
        setNodes(insertNode(removeNode(doc.nodes, d.id), null, at.index, s));
      } else setNodes(moveNode(doc.nodes, d.id, at.parent, at.index));
      setSel(d.id);
    }
  }

  // Typing straight onto the canvas.
  const inlineOn = useRef(false);
  function startInline(target: HTMLElement) {
    const holder = target.closest("[data-inline]") as HTMLElement | null;
    const nodeEl = target.closest("[data-pb]") as HTMLElement | null;
    if (!holder || !nodeEl) return false;
    const id = nodeEl.dataset.pb!;
    const node = findNode(doc.nodes, id);
    const key = holder.dataset.inline!;
    if (!node || widget(node.type)?.inline !== key) return false;
    const before = String(node.props[key] ?? "");
    inlineOn.current = true;
    holder.contentEditable = "true";
    holder.classList.add("pbe-typing");
    holder.focus();
    const range = document.createRange();
    range.selectNodeContents(holder);
    const s = window.getSelection();
    s?.removeAllRanges();
    s?.addRange(range);

    const multi = node.type === "heading" || node.type === "quote";
    const finish = (keep: boolean) => {
      holder.removeEventListener("blur", onBlur);
      holder.removeEventListener("keydown", onKey);
      holder.removeEventListener("paste", onPaste);
      holder.contentEditable = "false";
      holder.classList.remove("pbe-typing");
      inlineOn.current = false;
      const text = holder.innerText.replace(/ /g, " ").replace(/\n{3,}/g, "\n\n").trim();
      if (keep && text !== before) {
        setDoc((current) => {
          setPast((p) => [...p.slice(-79), current]);
          setFuture([]);
          return { ...current, nodes: updateNode(current.nodes, id, (n) => ({ ...n, props: { ...n.props, [key]: multi ? text : text.replace(/\n/g, " ") } })) };
        });
      }
      setRenderKey((k) => k + 1);
    };
    const onBlur = () => finish(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        holder.innerText = before;
        holder.blur();
      } else if (e.key === "Enter" && (!multi || !e.shiftKey)) {
        e.preventDefault();
        holder.blur();
      }
    };
    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      const t = e.clipboardData?.getData("text/plain") ?? "";
      document.execCommand("insertText", false, t);
    };
    holder.addEventListener("blur", onBlur);
    holder.addEventListener("keydown", onKey);
    holder.addEventListener("paste", onPaste);
    return true;
  }

  // ---------------------------------------------------------------- keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save(true);
        return;
      }
      if (typing(e.target) || inlineOn.current) return;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === "d" && sel) {
        e.preventDefault();
        duplicateSel();
      } else if (mod && e.key.toLowerCase() === "c" && sel) {
        copySel();
      } else if (mod && e.key.toLowerCase() === "v") {
        e.preventDefault();
        paste();
      } else if ((e.key === "Delete" || e.key === "Backspace") && sel) {
        e.preventDefault();
        removeSel();
      } else if (e.key === "Escape") {
        setSel(null);
        setMode("add");
        setLibrary(null);
        setLayouts(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---------------------------------------------------------------- the panel
  const spec = selected ? widget(selected.type) : null;
  const isTop = selected ? doc.nodes.some((n) => n.id === selected.id) : false;

  const setProp = (key: string, value: unknown) => {
    if (!selected) return;
    setNodes(updateNode(doc.nodes, selected.id, (n) => ({ ...n, props: { ...n.props, [key]: value } })), `${selected.id}:p:${key}`);
  };
  const setLook = (key: string, value: string) => {
    if (!selected) return;
    setNodes(updateNode(doc.nodes, selected.id, (n) => ({ ...n, style: setStyle(n.style, device, key, value) })), `${selected.id}:s:${device}:${key}`);
  };

  const shownWidgets = useMemo(
    () => WIDGETS.filter((wd) => (kind === "page" ? wd.cat !== "site" || ["logo", "menu", "social", "smallprint"].includes(wd.type) : true)).filter((wd) => !search || `${wd.label} ${wd.about}`.toLowerCase().includes(search.toLowerCase())),
    [kind, search]
  );

  const deviceLabel = DEVICES.find((d) => d.key === device)!.label.toLowerCase();
  const frameWidth = DEVICES.find((d) => d.key === device)!.width;

  const statusChip =
    publishAt && new Date(publishAt).getTime() > now
      ? { cls: "sched", text: `Goes live ${new Date(publishAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` }
      : status === "live"
        ? unpublished
          ? { cls: "changed", text: "Live, with changes not yet published" }
          : { cls: "live", text: "Live" }
        : { cls: "draft", text: "Draft, not on the site" };

  return (
    <div className={`pbe${navOpen ? " pbe-navon" : ""}`}>
      <datalist id="pb-links">
        {ctx.links.map(([href, label]) => (
          <option key={href} value={href}>
            {label}
          </option>
        ))}
      </datalist>

      {/* ------------------------------------------------------------ top bar */}
      <header className="pbe-top">
        <div className="pbe-top-l">
          <Link className="pbe-iconbtn" href="/global/content" aria-label="Back to Pages" title="Back to Pages">
            <PbIcon name="back" />
          </Link>
          <div className="pbe-title">
            <b>{info.title}</b>
            <span className={`pbe-chip ${statusChip.cls}`}>{statusChip.text}</span>
          </div>
        </div>

        <div className="pbe-devices" role="radiogroup" aria-label="Screen">
          {DEVICES.map((d) => (
            <button
              type="button"
              key={d.key}
              role="radio"
              aria-checked={device === d.key}
              className={device === d.key ? "on" : ""}
              title={`See it on a ${d.label.toLowerCase()}`}
              onClick={() => setDevice(d.key)}
            >
              <PbIcon name={d.icon} size={17} />
              <span>{d.label}</span>
            </button>
          ))}
        </div>

        <div className="pbe-top-r">
          <button type="button" className="pbe-iconbtn" onClick={undo} disabled={!past.length} title="Undo (Ctrl and Z)" aria-label="Undo">
            <PbIcon name="undo" />
          </button>
          <button type="button" className="pbe-iconbtn" onClick={redo} disabled={!future.length} title="Redo (Ctrl, Shift and Z)" aria-label="Redo">
            <PbIcon name="redo" />
          </button>
          <button type="button" className={`pbe-iconbtn${navOpen ? " on" : ""}`} onClick={() => setNavOpen((v) => !v)} title="Navigator: every part of the page as a list" aria-label="Navigator">
            <PbIcon name="layers" />
          </button>
          <button
            type="button"
            className="pbe-iconbtn"
            title="Preview in a new tab"
            aria-label="Preview"
            onClick={async () => {
              const win = window.open("about:blank", "_blank");
              if (dirty) await save(false, true);
              if (win) win.location.href = `/builder/${slug}/preview`;
            }}
          >
            <PbIcon name="eye" />
          </button>
          <span className="pbe-saved">{busy === "save" ? "Saving" : dirty ? "Not saved" : savedAt ? `Saved ${new Date(savedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}</span>
          <button type="button" className="pbe-btn pbe-btn-line" onClick={() => save(true)} disabled={busy !== null}>
            Save draft
          </button>
          <div className="pbe-pub">
            <button type="button" className="pbe-btn pbe-btn-dark" onClick={publish} disabled={busy !== null || !doc.nodes.length}>
              <PbIcon name="publish" size={16} />
              {busy === "publish" ? "Publishing" : status === "live" ? "Update" : "Publish"}
            </button>
            <button type="button" className="pbe-btn pbe-btn-dark pbe-pub-more" aria-label="More ways to publish" onClick={() => setPubMenu((v) => !v)}>
              <PbIcon name="down" size={15} />
            </button>
            {pubMenu ? (
              <div className="pbe-menu" role="menu">
                <div className="pbe-menu-sec">
                  <b>Publish later</b>
                  <input className="pbf-in" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
                  <button type="button" className="pbf-btn" onClick={schedule} disabled={busy !== null}>
                    Schedule
                  </button>
                  <small>It goes live by itself at that time, in your own time zone.</small>
                </div>
                {publishAt ? (
                  <button
                    type="button"
                    className="pbe-menu-i"
                    onClick={async () => {
                      const r = await cancelSchedule(slug);
                      if (r.ok) {
                        setPublishAt(null);
                        say("The schedule is cancelled.");
                      }
                      setPubMenu(false);
                    }}
                  >
                    Cancel the schedule
                  </button>
                ) : null}
                {status === "live" ? (
                  sureOff ? (
                    <div className="pbe-menu-sec">
                      <b>{kind === "page" ? (builtin ? "Show the coded version again?" : "Take the page off the site?") : `Go back to the coded ${kind}?`}</b>
                      <div className="pbe-ask-f">
                        <button type="button" className="pbf-btn" onClick={() => setSureOff(false)}>
                          Keep it live
                        </button>
                        <button
                          type="button"
                          className="pbf-btn pbf-btn-danger"
                          onClick={async () => {
                            const r = await unpublishPage(slug);
                            setSureOff(false);
                            setPubMenu(false);
                            if (r.error) return say(r.error, true);
                            setStatus("draft");
                            say(builtin ? "Unpublished. The site shows the coded version again." : "Unpublished. The address now shows nothing.");
                          }}
                        >
                          Unpublish
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="pbe-menu-i pbe-menu-danger" onClick={() => setSureOff(true)}>
                      Unpublish
                    </button>
                  )
                ) : null}
                {kind === "page" && status === "live" ? (
                  <a className="pbe-menu-i" href={info.path} target="_blank" rel="noreferrer">
                    Open the live page
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------ panel */}
      <aside className="pbe-panel">
        <nav className="pbe-ptabs" aria-label="Panel">
          {(
            [
              ["add", "widgets", "Add"],
              ["edit", "edit", "Edit"],
              ["page", "page", "Page"],
              ["history", "history", "History"],
            ] as const
          ).map(([k, icon, label]) => (
            <button
              type="button"
              key={k}
              className={mode === k ? "on" : ""}
              disabled={k === "edit" && !selected}
              onClick={() => setMode(k)}
            >
              <PbIcon name={icon} size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="pbe-pbody">
          {mode === "add" ? (
            <div className="pbe-add">
              {addAt ? (
                <div className="pbe-target">
                  Adding inside <b>{addAt.parent ? nameOf(findNode(doc.nodes, addAt.parent) ?? ({ type: "container", props: {} } as PbNode)) : "the page"}</b>
                  <button type="button" onClick={() => setAddAt(null)}>
                    Change
                  </button>
                </div>
              ) : selected ? (
                <div className="pbe-target">
                  {isContainer(selected) ? "Adding inside" : "Adding after"} <b>{nameOf(selected)}</b>
                </div>
              ) : null}
              <div className="pbe-add-acts">
                <button type="button" className="pbe-btn pbe-btn-line" onClick={() => setLayouts({ parent: null, index: doc.nodes.length })}>
                  <PbIcon name="box" size={16} /> New section
                </button>
                <button type="button" className="pbe-btn pbe-btn-line" onClick={() => setLibrary(defaultAt("container"))}>
                  <PbIcon name="library" size={16} /> Templates
                </button>
              </div>
              <input className="pbf-in pbe-search" placeholder="Search widgets" value={search} onChange={(e) => setSearch(e.target.value)} />
              {CATEGORIES.map(([cat, label]) => {
                const list = shownWidgets.filter((wd) => wd.cat === cat);
                if (!list.length) return null;
                return (
                  <section key={cat} className="pbe-cat">
                    <h3>{label}</h3>
                    <div className="pbe-tiles">
                      {list.map((wd) => (
                        <button
                          type="button"
                          key={wd.type}
                          className="pbe-tile"
                          title={wd.about}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "copy";
                            e.dataTransfer.setData("text/plain", wd.type);
                            drag.current = { kind: "new", type: wd.type };
                          }}
                          onDragEnd={() => {
                            drag.current = null;
                            setDrop(null);
                          }}
                          onClick={() => addWidget(wd.type)}
                        >
                          <PbIcon name={wd.icon} size={22} />
                          <span>{wd.label}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
              <p className="pbe-note">Drag a widget onto the page, or click it to add it {selected ? (isContainer(selected) ? "inside the selected container" : "after the selected widget") : "at the end"}.</p>
            </div>
          ) : null}

          {mode === "edit" && selected && spec ? (
            <div className="pbe-edit">
              <div className="pbe-crumbs">
                {selPath.map((n, i) => (
                  <span key={n.id}>
                    {i ? <PbIcon name="chev" size={12} /> : null}
                    <button type="button" className={n.id === sel ? "on" : ""} onClick={() => setSel(n.id)}>
                      {nameOf(n)}
                    </button>
                  </span>
                ))}
              </div>
              <div className="pbe-etabs">
                {(
                  [
                    ["content", "Content"],
                    ["style", "Style"],
                    ["advanced", "Advanced"],
                  ] as const
                ).map(([k, l]) => (
                  <button type="button" key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
                    {l}
                  </button>
                ))}
              </div>

              {tab === "content" ? (
                <div className="pbe-fields">
                  {spec.fields
                    .filter((f) => !(selected.type === "container" && f.key === "width" && !isTop))
                    .filter((f) => !f.when || f.when[1].includes(String(selected.props[f.when[0]] ?? "")))
                    .map((f) => (
                      <FieldControl key={`${selected.id}-${f.key}`} idKey={selected.id} field={f} value={selected.props[f.key]} ctx={ctx} onChange={(v) => setProp(f.key, v)} />
                    ))}
                  {selected.type === "container" ? (
                    <div className="pbe-inside">
                      <span className="pbf-l">What is inside</span>
                      <div className="pbe-add-acts">
                        <button
                          type="button"
                          className="pbf-btn"
                          onClick={() => {
                            setAddAt({ parent: selected.id, index: selected.kids?.length ?? 0 });
                            setMode("add");
                          }}
                        >
                          <PbIcon name="plus" size={15} /> Add a widget
                        </button>
                        <button type="button" className="pbf-btn" onClick={() => setLayouts({ parent: selected.id, index: selected.kids?.length ?? 0 })}>
                          <PbIcon name="box" size={15} /> Add columns
                        </button>
                      </div>
                    </div>
                  ) : null}
                  {spec.live ? <p className="pbe-note">These rows come from the platform and stay up to date by themselves.</p> : null}
                  {spec.inline ? <p className="pbe-note">Double click it on the page to type straight onto it.</p> : null}
                </div>
              ) : null}

              {tab !== "content" ? (
                <div className="pbe-fields">
                  <div className="pbe-dev">
                    <span>
                      Setting for <b>{deviceLabel}s</b>
                      {device === "d" ? ", and smaller screens unless they have their own" : ""}
                    </span>
                    <span className="pbe-dev-b">
                      {DEVICES.map((d) => (
                        <button type="button" key={d.key} className={device === d.key ? "on" : ""} title={d.label} aria-label={d.label} onClick={() => setDevice(d.key)}>
                          <PbIcon name={d.icon} size={15} />
                        </button>
                      ))}
                    </span>
                  </div>
                  {(tab === "style" ? spec.styles : ["spacing", "position", "effects"]).map((g, gi) => {
                    const group = STYLE_GROUPS[g];
                    if (!group || (group.containerOnly && selected.type !== "container")) return null;
                    return (
                      <details key={g} className="pbe-grp" open={gi < 2}>
                        <summary>{group.label}</summary>
                        {group.fields.map((f) => (
                          <StyleControl
                            key={`${selected.id}-${device}-${f.key}`}
                            field={f}
                            value={selected.style?.[device]?.[f.key] ?? ""}
                            inherited={device === "d" ? undefined : styleAt(selected.style, device === "m" ? "t" : "d", f.key)}
                            onChange={(v) => setLook(f.key, v)}
                          />
                        ))}
                      </details>
                    );
                  })}
                  {tab === "advanced" ? (
                    <details className="pbe-grp" open>
                      <summary>Names and links</summary>
                      <FieldControl field={{ key: "_name", label: "Name in the Navigator", kind: "text", placeholder: nameOf({ ...selected, props: { ...selected.props, _name: "" } }) }} value={selected.props._name} ctx={ctx} onChange={(v) => setProp("_name", v)} />
                      {ADVANCED_FIELDS.map((f) => (
                        <FieldControl key={f.key} field={f} value={selected.props[f.key]} ctx={ctx} onChange={(v) => setProp(f.key, v)} />
                      ))}
                    </details>
                  ) : null}
                </div>
              ) : null}

              <div className="pbe-edit-f">
                <button type="button" className="pbf-btn" onClick={() => duplicateSel()}>
                  <PbIcon name="copy" size={15} /> Duplicate
                </button>
                <button type="button" className="pbf-btn pbf-btn-danger" onClick={() => removeSel()}>
                  <PbIcon name="trash" size={15} /> Delete
                </button>
              </div>
            </div>
          ) : null}

          {mode === "edit" && !selected ? <p className="pbe-note">Click anything on the page to change it.</p> : null}

          {mode === "page" ? (
            <PageSettingsPanel
              slug={slug}
              kind={kind}
              builtin={builtin}
              info={info}
              doc={doc}
              ctx={ctx}
              onDoc={(d) => change(d)}
              onSaved={(next, note) => {
                setInfo(next);
                say(note);
              }}
              onSaveTemplate={() => setAsking({ kind: "page", doc })}
              onDuplicate={async () => {
                await save(false, true);
                const r = await createPage({ title: `${info.title}, copy`, path: `${info.path === "/" ? "/home" : info.path}-copy`, from: `copy:${slug}` });
                if (r.error) return say(r.error, true);
                router.push(`/builder/${r.slug}`);
              }}
              onDelete={async () => {
                const r = await deletePage(slug);
                if (r.error) return say(r.error, true);
                router.push("/global/content?deleted=1");
              }}
            />
          ) : null}

          {mode === "history" ? (
            <History
              slug={slug}
              onLoad={(d, label) => {
                change(d);
                setRenderKey((k) => k + 1);
                setSel(null);
                say(`Loaded the version from ${label}. Save or publish to keep it; undo to go back.`);
              }}
            />
          ) : null}
        </div>
      </aside>

      {/* ------------------------------------------------------------ canvas */}
      <main className="pbe-canvas" onClick={() => setPubMenu(false)}>
        <div className={`pbe-frame pbe-dev-${device}`} style={frameWidth ? { width: frameWidth } : undefined}>
          {kind === "header" ? <div className="pbe-ctx">The header sits across the top of every public page.</div> : null}
          {kind === "footer" ? <div className="pbe-ctx">The footer sits along the bottom of every public page.</div> : null}
          <div
            ref={frame}
            className="pbe-page"
            onMouseOver={(e) => {
              const el = (e.target as HTMLElement).closest("[data-pb]") as HTMLElement | null;
              setHover(el?.dataset.pb ?? null);
            }}
            onMouseLeave={() => setHover(null)}
            onClickCapture={(e) => {
              const t = e.target as HTMLElement;
              if (t.closest(".pbe-ov")) return;
              if (inlineOn.current && t.closest(".pbe-typing")) return;
              if (t.closest("a, button, input, select, textarea, summary, label")) e.preventDefault();
              const empty = t.closest("[data-pb-empty]") as HTMLElement | null;
              if (empty) {
                const id = empty.dataset.pbEmpty!;
                setSel(id);
                setAddAt({ parent: id, index: 0 });
                setMode("add");
                return;
              }
              const el = t.closest("[data-pb]") as HTMLElement | null;
              if (el) choose(el.dataset.pb!);
            }}
            onDoubleClick={(e) => {
              if (startInline(e.target as HTMLElement)) e.preventDefault();
            }}
            onSubmitCapture={(e) => e.preventDefault()}
            onDragOver={(e) => {
              if (!drag.current) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = drag.current.kind === "move" ? "move" : "copy";
              const t = dropTarget(e.clientX, e.clientY);
              setDrop((d) => (JSON.stringify(d) === JSON.stringify(t) ? d : t));
            }}
            onDragLeave={(e) => {
              if (!frame.current?.contains(e.relatedTarget as Node)) setDrop(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              onDrop();
            }}
          >
            <PbRender key={renderKey} doc={doc} data={data} editing />

            {!doc.nodes.length ? (
              <div className="pbe-blank">
                <b>{kind === "page" ? "An empty page" : `An empty ${kind}`}</b>
                <p>Start with a ready made page or section, or add a section and fill it.</p>
                <div className="pbe-add-acts">
                  <button type="button" className="pbe-btn pbe-btn-dark" onClick={() => setLibrary({ parent: null, index: 0 })}>
                    <PbIcon name="library" size={16} /> Choose a template
                  </button>
                  <button type="button" className="pbe-btn pbe-btn-line" onClick={() => setLayouts({ parent: null, index: 0 })}>
                    <PbIcon name="box" size={16} /> Add a section
                  </button>
                </div>
              </div>
            ) : null}

            <div className="pbe-addsec">
              <button type="button" onClick={() => setLayouts({ parent: null, index: doc.nodes.length })} title="Add a section">
                <PbIcon name="plus" size={18} />
              </button>
              <button type="button" onClick={() => setLibrary({ parent: null, index: doc.nodes.length })} title="Add from the templates">
                <PbIcon name="library" size={18} />
              </button>
              <span>Drag a widget here, or add a section</span>
            </div>

            {/* What the pointer is over, what is chosen, and where a drop lands. */}
            <div className="pbe-ov" aria-hidden={false}>
              {boxes.hover && hover ? (
                <div className={`pbe-hov${isContainer(findNode(doc.nodes, hover)) ? " c" : ""}`} style={boxes.hover}>
                  <span>{nameOf(findNode(doc.nodes, hover) ?? ({ type: "container", props: {} } as PbNode))}</span>
                </div>
              ) : null}
              {boxes.sel && selected ? (
                <div className={`pbe-sel${isContainer(selected) ? " c" : ""}`} style={boxes.sel}>
                  <div className={`pbe-tools${boxes.sel.top < 34 ? " below" : ""}`}>
                    <span
                      className="pbe-handle"
                      draggable
                      title="Drag to move"
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", selected.id);
                        drag.current = { kind: "move", id: selected.id };
                      }}
                      onDragEnd={() => {
                        drag.current = null;
                        setDrop(null);
                      }}
                    >
                      <PbIcon name="drag" size={15} />
                      {nameOf(selected)}
                    </span>
                    {selPath.length > 1 ? (
                      <button type="button" title="Select the container around it" aria-label="Select the container around it" onClick={() => setSel(selPath[selPath.length - 2].id)}>
                        <PbIcon name="parent" size={15} />
                      </button>
                    ) : null}
                    <button type="button" title="Move up" aria-label="Move up" onClick={() => nudge(selected.id, -1)}>
                      <PbIcon name="up" size={15} />
                    </button>
                    <button type="button" title="Move down" aria-label="Move down" onClick={() => nudge(selected.id, 1)}>
                      <PbIcon name="down" size={15} />
                    </button>
                    {isContainer(selected) ? (
                      <button
                        type="button"
                        title="Add inside"
                        aria-label="Add inside"
                        onClick={() => {
                          setAddAt({ parent: selected.id, index: selected.kids?.length ?? 0 });
                          setMode("add");
                        }}
                      >
                        <PbIcon name="plus" size={15} />
                      </button>
                    ) : null}
                    <button type="button" title="Duplicate (Ctrl and D)" aria-label="Duplicate" onClick={() => duplicateSel()}>
                      <PbIcon name="copy" size={15} />
                    </button>
                    {isContainer(selected) ? (
                      <button type="button" title="Save as a template" aria-label="Save as a template" onClick={() => setAsking({ kind: "section", doc: { v: 1, nodes: [selected] } })}>
                        <PbIcon name="save" size={15} />
                      </button>
                    ) : null}
                    <button type="button" title="Delete (Delete key)" aria-label="Delete" onClick={() => removeSel()}>
                      <PbIcon name="trash" size={15} />
                    </button>
                  </div>
                  {isTop ? (
                    <button type="button" className="pbe-insert" title="Add a section below" aria-label="Add a section below" onClick={() => setLayouts({ parent: null, index: doc.nodes.findIndex((n) => n.id === selected.id) + 1 })}>
                      <PbIcon name="plus" size={14} />
                    </button>
                  ) : null}
                </div>
              ) : null}
              {drop ? <div className={`pbe-drop${drop.inside ? " inside" : ""}`} style={drop.line} /> : null}
            </div>
          </div>
        </div>
      </main>

      {navOpen ? (
        <Navigator
          nodes={doc.nodes}
          sel={sel}
          device={device}
          onSelect={(id) => choose(id)}
          onHover={setHover}
          onDragStart={(id) => (drag.current = { kind: "move", id })}
          onDropAt={({ id, where }) => {
            const d = drag.current;
            drag.current = null;
            if (!d || d.kind !== "move" || d.id === id) return;
            const target = findNode(doc.nodes, id);
            if (!target) return;
            if (where === "inside") setNodes(moveNode(doc.nodes, d.id, id, target.kids?.length ?? 0));
            else {
              const at = parentOf(doc.nodes, id)!;
              const moving = findNode(doc.nodes, d.id)!;
              if (!at.parent && !isContainer(moving)) {
                const s = section([100]);
                s.kids = [moving];
                setNodes(insertNode(removeNode(doc.nodes, d.id), null, at.index + (where === "after" ? 1 : 0), s));
              } else setNodes(moveNode(doc.nodes, d.id, at.parent?.id ?? null, at.index + (where === "after" ? 1 : 0)));
            }
            setSel(d.id);
          }}
          onClose={() => setNavOpen(false)}
        />
      ) : null}

      {/* ------------------------------------------------------------ layouts */}
      {layouts ? (
        <div className="pbl-back" role="dialog" aria-modal="true" aria-label="Choose a layout" onClick={() => setLayouts(null)}>
          <div className="pbe-layouts" onClick={(e) => e.stopPropagation()}>
            <b>{layouts.parent ? "Columns inside this container" : "A new section"}</b>
            <p className="pbe-note">Choose how many columns. You can change their widths and stack them differently on phones later.</p>
            <div className="pbe-layouts-g">
              {LAYOUTS.map((l) => (
                <button
                  type="button"
                  key={l.key}
                  title={l.label}
                  draggable
                  onDragStart={() => {
                    drag.current = { kind: "layout", cols: l.cols };
                    setLayouts(null);
                  }}
                  onClick={() => addLayout(l.cols, layouts)}
                >
                  <span className="pbe-lay">
                    {l.cols.map((c, i) => (
                      <i key={i} style={{ flex: c }} />
                    ))}
                  </span>
                  <small>{l.label}</small>
                </button>
              ))}
            </div>
            {!layouts.parent ? (
              <button
                type="button"
                className="pbf-btn"
                onClick={() => {
                  const at = layouts;
                  setLayouts(null);
                  setLibrary(at);
                }}
              >
                <PbIcon name="library" size={15} /> Or start from a ready made section
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {library ? (
        <Library
          onClose={() => setLibrary(null)}
          onInsert={(tpl) => insertDoc(tpl, library)}
          onReplace={(tpl) => {
            change({ ...doc, nodes: tpl.nodes.map(cloneFresh) });
            setLibrary(null);
            setSel(null);
            say("The page was replaced. Undo brings the old one back.");
          }}
        />
      ) : null}

      {asking ? (
        <AskName
          title={asking.kind === "page" ? "Save the whole page as a template" : "Save this section as a template"}
          onCancel={() => setAsking(null)}
          onDone={async (name) => {
            const r = await saveTemplate(name, asking.kind, asking.doc);
            setAsking(null);
            if (r.error) say(r.error, true);
            else say("Saved. It is under Templates, Saved by the team.");
          }}
        />
      ) : null}

      {toast ? (
        <div className={`pbe-toast${toast.bad ? " bad" : ""}`} role="status">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
