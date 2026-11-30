import { cache } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { isDoc, type PbDoc } from "./types";

// Reading built pages for the public site.

export type PageRow = {
  slug: string;
  title: string;
  path: string;
  kind: "page" | "header" | "footer";
  status: "draft" | "live";
  builtin: boolean;
  doc: PbDoc | null;
  scheduled_doc: PbDoc | null;
  publish_at: string | null;
  search_title: string | null;
  search_description: string | null;
  share_image: string | null;
  noindex: boolean;
  updated_at: string;
  published_at: string | null;
};

export const PAGE_COLUMNS =
  "slug, title, path, kind, status, builtin, doc, scheduled_doc, publish_at, search_title, search_description, share_image, noindex, updated_at, published_at";

// The first part of every address the site already uses. A new page
// cannot take one of these.
export const RESERVED = [
  "admin", "api", "apply", "auth", "builder", "businesses", "certificates", "circles", "contact", "directory",
  "discover", "e", "educator", "events", "for-you", "global", "groups", "home", "how-it-works", "jobs", "lead",
  "learning", "legal", "library", "live", "login", "market-exploration", "markets", "me", "media", "members",
  "membership", "menu", "messages", "more", "my-circle", "my-village", "network", "notifications", "photos",
  "pods", "re-enrol", "renew", "report", "reset-password", "search", "settings", "suggestions", "testing",
  "upgrade", "village", "villages", "watch", "welcome", "icons", "brand", "sitemap.xml", "robots.txt",
  "manifest.webmanifest", "sw.js", "favicon.ico",
];

export function cleanPath(raw: string): string {
  const p = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/[^a-z0-9/-]+/g, "-")
    .replace(/\/+/g, "/")
    .replace(/-+/g, "-")
    .replace(/(^-|-$)/g, "")
    .replace(/\/-|-\//g, "/")
    .replace(/\/$/, "");
  return p.startsWith("/") ? p : `/${p}`;
}

export function pathProblem(path: string): string | null {
  if (!/^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(path))
    return "An address is made of small letters, numbers and hyphens, such as /about-us.";
  const first = path.split("/")[1];
  if (RESERVED.includes(first)) return `${path} is already used by the site. Choose another address.`;
  return null;
}

// The tree a page shows the public right now: a scheduled version once
// its time has come, otherwise the published one.
export function shownDoc(row: Pick<PageRow, "status" | "doc" | "scheduled_doc" | "publish_at">): PbDoc | null {
  if (row.scheduled_doc && row.publish_at && new Date(row.publish_at).getTime() <= Date.now() && isDoc(row.scheduled_doc))
    return row.scheduled_doc;
  if (row.status === "live" && isDoc(row.doc) && row.doc.nodes.length) return row.doc;
  return null;
}

export const builtPage = cache(async function builtPage(slug: string): Promise<{ row: PageRow; doc: PbDoc } | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("pages").select(PAGE_COLUMNS).eq("slug", slug).maybeSingle();
    if (!data) return null;
    const row = data as PageRow;
    const doc = shownDoc(row);
    return doc ? { row, doc } : null;
  } catch {
    return null;
  }
});

export const builtPageAt = cache(async function builtPageAt(path: string): Promise<{ row: PageRow; doc: PbDoc } | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("pages").select(PAGE_COLUMNS).eq("path", path).eq("kind", "page").maybeSingle();
    if (!data) return null;
    const row = data as PageRow;
    const doc = shownDoc(row);
    return doc ? { row, doc } : null;
  } catch {
    return null;
  }
});

// The search and sharing details of a page, over what the code says,
// once the page has been published from the builder.
export async function pageMeta(slug: string, base: Metadata): Promise<Metadata> {
  const built = await builtPage(slug);
  if (!built) return base;
  return metaOf(built.row, base);
}

export function metaOf(row: PageRow, base: Metadata = {}): Metadata {
  const title = row.search_title || (base.title as string | undefined) || row.title;
  const description = row.search_description || base.description || undefined;
  return {
    ...base,
    title,
    description,
    robots: row.noindex ? { index: false, follow: true } : base.robots,
    openGraph: {
      ...(base.openGraph ?? {}),
      title,
      description: description ?? undefined,
      images: row.share_image ? [{ url: row.share_image }] : base.openGraph?.images,
    },
  };
}
