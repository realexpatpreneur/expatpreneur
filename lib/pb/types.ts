// The page builder's document: a tree of containers and widgets.
//
// A container holds other containers or widgets and lays them out in a
// row or a column. A section is simply a container at the top of the
// page; columns are containers inside it. Every node carries its own
// content (props) and its own look, set separately for computers,
// tablets and phones (style).

export type Device = "d" | "t" | "m";
export const DEVICES: { key: Device; label: string; icon: string; width: number }[] = [
  { key: "d", label: "Computer", icon: "desktop", width: 0 },
  { key: "t", label: "Tablet", icon: "tablet", width: 820 },
  { key: "m", label: "Phone", icon: "phone", width: 390 },
];

export type StyleValues = Record<string, string>;
export type NodeStyle = Partial<Record<Device, StyleValues>>;
export type Props = Record<string, unknown>;

export type PbNode = {
  id: string;
  type: string;
  props: Props;
  style?: NodeStyle;
  kids?: PbNode[];
};

export type PageSettings = {
  hideHeader?: boolean;
  hideFooter?: boolean;
  background?: string;
  // For the site header: whether it stays at the top while scrolling.
  sticky?: boolean;
};

export type PbDoc = {
  v: 1;
  nodes: PbNode[];
  settings?: PageSettings;
};

export const emptyDoc = (): PbDoc => ({ v: 1, nodes: [], settings: {} });

export const isDoc = (x: unknown): x is PbDoc =>
  !!x && typeof x === "object" && Array.isArray((x as PbDoc).nodes);

// Short ids, unique enough within one page.
export function newId() {
  return Math.random().toString(36).slice(2, 9);
}

export const isContainer = (n: PbNode | undefined | null) => n?.type === "container";

// ------------------------------------------------------------------ walking

export function findNode(nodes: PbNode[], id: string): PbNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.kids) {
      const hit = findNode(n.kids, id);
      if (hit) return hit;
    }
  }
  return null;
}

// The chain from the top of the page down to the node, the node last.
export function pathTo(nodes: PbNode[], id: string, trail: PbNode[] = []): PbNode[] | null {
  for (const n of nodes) {
    const here = [...trail, n];
    if (n.id === id) return here;
    if (n.kids) {
      const hit = pathTo(n.kids, id, here);
      if (hit) return hit;
    }
  }
  return null;
}

export function parentOf(nodes: PbNode[], id: string): { parent: PbNode | null; index: number } | null {
  const i = nodes.findIndex((n) => n.id === id);
  if (i >= 0) return { parent: null, index: i };
  for (const n of nodes) {
    if (!n.kids) continue;
    const j = n.kids.findIndex((k) => k.id === id);
    if (j >= 0) return { parent: n, index: j };
    const deeper = parentOf(n.kids, id);
    if (deeper) return deeper;
  }
  return null;
}

export function walk(nodes: PbNode[], fn: (n: PbNode) => void) {
  for (const n of nodes) {
    fn(n);
    if (n.kids) walk(n.kids, fn);
  }
}

// ------------------------------------------------------------------ changing
// Every change returns a new tree; nothing is changed in place, which is
// what lets every step be undone.

export function mapNodes(nodes: PbNode[], fn: (n: PbNode) => PbNode): PbNode[] {
  return nodes.map((n) => {
    const next = fn(n);
    return next.kids ? { ...next, kids: mapNodes(next.kids, fn) } : next;
  });
}

export function updateNode(nodes: PbNode[], id: string, fn: (n: PbNode) => PbNode): PbNode[] {
  return nodes.map((n) => {
    if (n.id === id) return fn(n);
    if (n.kids) return { ...n, kids: updateNode(n.kids, id, fn) };
    return n;
  });
}

export function removeNode(nodes: PbNode[], id: string): PbNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => (n.kids ? { ...n, kids: removeNode(n.kids, id) } : n));
}

// Put a node into a container (or the top of the page when parentId is
// null) at a position.
export function insertNode(nodes: PbNode[], parentId: string | null, index: number, node: PbNode): PbNode[] {
  if (parentId === null) {
    const next = [...nodes];
    next.splice(Math.max(0, Math.min(index, next.length)), 0, node);
    return next;
  }
  return nodes.map((n) => {
    if (n.id === parentId) {
      const kids = [...(n.kids ?? [])];
      kids.splice(Math.max(0, Math.min(index, kids.length)), 0, node);
      return { ...n, kids };
    }
    if (n.kids) return { ...n, kids: insertNode(n.kids, parentId, index, node) };
    return n;
  });
}

export function containsId(node: PbNode, id: string): boolean {
  if (node.id === id) return true;
  return (node.kids ?? []).some((k) => containsId(k, id));
}

// Move a node to a new place. A container cannot go inside itself.
export function moveNode(nodes: PbNode[], id: string, parentId: string | null, index: number): PbNode[] {
  const node = findNode(nodes, id);
  if (!node) return nodes;
  if (parentId && containsId(node, parentId)) return nodes;
  const from = parentOf(nodes, id);
  let at = index;
  if (from && (from.parent?.id ?? null) === parentId && from.index < index) at -= 1;
  return insertNode(removeNode(nodes, id), parentId, at, node);
}

// A copy with fresh ids all the way down, for duplicating, pasting and
// inserting templates.
export function cloneFresh(node: PbNode): PbNode {
  return {
    ...node,
    id: newId(),
    props: JSON.parse(JSON.stringify(node.props ?? {})),
    style: node.style ? JSON.parse(JSON.stringify(node.style)) : undefined,
    kids: node.kids?.map(cloneFresh),
  };
}

export function duplicateNode(nodes: PbNode[], id: string): { nodes: PbNode[]; copy: string | null } {
  const node = findNode(nodes, id);
  const at = parentOf(nodes, id);
  if (!node || !at) return { nodes, copy: null };
  const copy = cloneFresh(node);
  return { nodes: insertNode(nodes, at.parent?.id ?? null, at.index + 1, copy), copy: copy.id };
}

// ------------------------------------------------------------------ style

// The value that applies on a device: a phone takes the tablet's value
// unless it has its own, and the tablet takes the computer's.
export function styleAt(style: NodeStyle | undefined, device: Device, key: string): string | undefined {
  const order: Device[] = device === "m" ? ["m", "t", "d"] : device === "t" ? ["t", "d"] : ["d"];
  for (const d of order) {
    const v = style?.[d]?.[key];
    if (v !== undefined && v !== "") return v;
  }
  return undefined;
}

export function setStyle(style: NodeStyle | undefined, device: Device, key: string, value: string): NodeStyle {
  const next: NodeStyle = { ...(style ?? {}) };
  const here = { ...(next[device] ?? {}) };
  if (value === "" || value === undefined) delete here[key];
  else here[key] = value;
  next[device] = here;
  return next;
}
