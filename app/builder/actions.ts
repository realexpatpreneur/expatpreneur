"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireGlobal } from "@/lib/access";
import { record } from "@/lib/audit";
import { isDoc, emptyDoc, type PbDoc, type PbNode } from "@/lib/pb/types";
import { pbData, type PbData } from "@/lib/pb/data";
import { cleanPath, pathProblem } from "@/lib/pb/pages";
import { startingDoc } from "@/lib/pb/existing";
import { STARTERS } from "@/lib/pb/templates";

export type Result = { ok?: boolean; error?: string; at?: string };

// A page tree that came from the browser, checked before it is stored.
function checked(doc: unknown): PbDoc | null {
  if (!isDoc(doc)) return null;
  const size = JSON.stringify(doc).length;
  if (size > 1_500_000) return null;
  return { v: 1, nodes: doc.nodes, settings: doc.settings ?? {} };
}

async function pageRow(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("pages").select("slug, title, path, kind, builtin, doc, status").eq("slug", slug).maybeSingle();
  return data as { slug: string; title: string; path: string; kind: string; builtin: boolean; doc: PbDoc | null; status: string } | null;
}

// Where the change shows, so the next visitor sees it at once.
function refresh(row: { path: string; kind: string }) {
  if (row.kind === "page") revalidatePath(row.path);
  else revalidatePath("/", "layout");
}

async function keep(slug: string, kind: string, doc: PbDoc, title: string, by: string) {
  const supabase = await createClient();
  await supabase.from("page_revisions").insert({ slug, kind, doc, title, created_by: by });
  // The newest sixty of each page are enough to go back to.
  const { data: old } = await supabase
    .from("page_revisions")
    .select("id")
    .eq("slug", slug)
    .order("created_at", { ascending: false })
    .range(60, 400);
  if (old?.length) await supabase.from("page_revisions").delete().in("id", old.map((r) => r.id));
}

// ------------------------------------------------------------------ saving

export async function saveDraft(slug: string, raw: unknown, asRevision = true): Promise<Result> {
  const admin = await requireGlobal();
  const doc = checked(raw);
  if (!doc) return { error: "The page could not be read. Nothing was saved." };
  const row = await pageRow(slug);
  if (!row) return { error: "That page no longer exists." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("page_drafts")
    .upsert({ slug, doc, updated_by: admin.userId, updated_at: new Date().toISOString() });
  if (error) return { error: "The draft did not save. Check the 0106 page builder update has been run." };
  if (asRevision) await keep(slug, "saved", doc, row.title, admin.userId);
  return { ok: true, at: new Date().toISOString() };
}

export async function publishPage(slug: string, raw: unknown): Promise<Result> {
  const admin = await requireGlobal();
  const doc = checked(raw);
  if (!doc) return { error: "The page could not be read. Nothing was published." };
  if (!doc.nodes.length) return { error: "The page is empty. Add a section before publishing." };
  const row = await pageRow(slug);
  if (!row) return { error: "That page no longer exists." };
  const supabase = await createClient();
  await supabase.from("page_drafts").upsert({ slug, doc, updated_by: admin.userId, updated_at: new Date().toISOString() });
  const { error } = await supabase
    .from("pages")
    .update({
      doc,
      status: "live",
      scheduled_doc: null,
      publish_at: null,
      published_at: new Date().toISOString(),
      published_by: admin.userId,
      updated_by: admin.userId,
    })
    .eq("slug", slug);
  if (error) return { error: "It did not publish. Try again in a moment." };
  await keep(slug, "published", doc, row.title, admin.userId);
  await record(admin.userId, "page.published", "page", slug, { path: row.path });
  refresh(row);
  return { ok: true, at: new Date().toISOString() };
}

export async function schedulePage(slug: string, raw: unknown, when: string): Promise<Result> {
  const admin = await requireGlobal();
  const doc = checked(raw);
  if (!doc || !doc.nodes.length) return { error: "The page is empty. Add a section first." };
  const at = new Date(when);
  if (Number.isNaN(at.getTime())) return { error: "Choose a date and time." };
  if (at.getTime() < Date.now() + 60_000) return { error: "Choose a time in the future, or publish now." };
  const row = await pageRow(slug);
  if (!row) return { error: "That page no longer exists." };
  const supabase = await createClient();
  await supabase.from("page_drafts").upsert({ slug, doc, updated_by: admin.userId, updated_at: new Date().toISOString() });
  const { error } = await supabase
    .from("pages")
    .update({ scheduled_doc: doc, publish_at: at.toISOString(), updated_by: admin.userId })
    .eq("slug", slug);
  if (error) return { error: "It did not schedule. Try again in a moment." };
  await keep(slug, "scheduled", doc, row.title, admin.userId);
  await record(admin.userId, "page.scheduled", "page", slug, { path: row.path, at: at.toISOString() });
  refresh(row);
  return { ok: true, at: at.toISOString() };
}

export async function cancelSchedule(slug: string): Promise<Result> {
  const admin = await requireGlobal();
  const supabase = await createClient();
  const { error } = await supabase.from("pages").update({ scheduled_doc: null, publish_at: null, updated_by: admin.userId }).eq("slug", slug);
  if (error) return { error: "That did not work. Try again." };
  const row = await pageRow(slug);
  if (row) refresh(row);
  return { ok: true };
}

export async function unpublishPage(slug: string): Promise<Result> {
  const admin = await requireGlobal();
  const row = await pageRow(slug);
  if (!row) return { error: "That page no longer exists." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("pages")
    .update({ status: "draft", scheduled_doc: null, publish_at: null, updated_by: admin.userId })
    .eq("slug", slug);
  if (error) return { error: "That did not work. Try again." };
  if (row.doc && isDoc(row.doc)) await keep(slug, "unpublished", row.doc, row.title, admin.userId);
  await record(admin.userId, "page.unpublished", "page", slug, { path: row.path });
  refresh(row);
  return { ok: true };
}

// ------------------------------------------------------------------ settings

export type PageSettingsInput = {
  title: string;
  path?: string;
  search_title: string;
  search_description: string;
  share_image: string;
  noindex: boolean;
};

export async function savePageSettings(slug: string, input: PageSettingsInput): Promise<Result & { path?: string }> {
  const admin = await requireGlobal();
  const row = await pageRow(slug);
  if (!row) return { error: "That page no longer exists." };
  const title = input.title.trim();
  if (!title) return { error: "Give the page a name." };
  const update: Record<string, unknown> = {
    title,
    search_title: input.search_title.trim() || null,
    search_description: input.search_description.trim() || null,
    share_image: /^(https?:\/\/|\/)\S+$/.test(input.share_image.trim()) ? input.share_image.trim() : null,
    noindex: Boolean(input.noindex),
    updated_by: admin.userId,
  };
  let path = row.path;
  if (row.kind === "page" && !row.builtin && input.path !== undefined) {
    path = cleanPath(input.path);
    const problem = pathProblem(path);
    if (problem) return { error: problem };
    update.path = path;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("pages").update(update).eq("slug", slug);
  if (error) return { error: error.code === "23505" ? `Another page already uses ${path}.` : "The settings did not save." };
  if (path !== row.path) revalidatePath(row.path);
  refresh({ path, kind: row.kind });
  return { ok: true, path };
}

// ------------------------------------------------------------------ pages

function slugFrom(path: string) {
  return `p-${path.replace(/^\//, "").replace(/\//g, "-")}`.slice(0, 60);
}

export async function createPage(input: { title: string; path: string; from: string }): Promise<Result & { slug?: string }> {
  const admin = await requireGlobal();
  const title = input.title.trim();
  if (!title) return { error: "Give the page a name." };
  const path = cleanPath(input.path || title);
  const problem = pathProblem(path);
  if (problem) return { error: problem };

  // What it starts with: nothing, a starter page, a saved template, or a
  // copy of another page as it is being worked on.
  let doc: PbDoc = emptyDoc();
  const supabase = await createClient();
  if (input.from.startsWith("starter:")) {
    const s = STARTERS.find((t) => t.key === input.from.slice(8) && t.kind === "page");
    if (s) doc = s.make();
  } else if (input.from.startsWith("template:")) {
    const { data } = await supabase.from("page_templates").select("doc").eq("id", input.from.slice(9)).maybeSingle();
    if (data && isDoc(data.doc)) doc = data.doc;
  } else if (input.from.startsWith("copy:")) {
    const from = input.from.slice(5);
    const { data } = await supabase.from("page_drafts").select("doc").eq("slug", from).maybeSingle();
    if (data && isDoc(data.doc)) doc = data.doc;
    else {
      const { data: live } = await supabase.from("pages").select("doc").eq("slug", from).maybeSingle();
      doc = live && isDoc(live.doc) ? live.doc : startingDoc(from) ?? emptyDoc();
    }
  }

  let slug = slugFrom(path);
  const { data: taken } = await supabase.from("pages").select("slug").eq("slug", slug).maybeSingle();
  if (taken) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const { error } = await supabase.from("pages").insert({
    slug,
    title,
    path,
    kind: "page",
    status: "draft",
    builtin: false,
    blocks: [],
    updated_by: admin.userId,
  });
  if (error) return { error: error.code === "23505" ? `Another page already uses ${path}.` : "The page was not created. Check the 0106 page builder update has been run." };
  await supabase.from("page_drafts").insert({ slug, doc, updated_by: admin.userId });
  await record(admin.userId, "page.created", "page", slug, { path });
  revalidatePath("/global/content");
  return { ok: true, slug };
}

export async function deletePage(slug: string): Promise<Result> {
  const admin = await requireGlobal();
  const row = await pageRow(slug);
  if (!row) return { error: "That page no longer exists." };
  if (row.builtin) return { error: "This page is part of the site and cannot be deleted. Unpublish it instead." };
  const supabase = await createClient();
  const { error } = await supabase.from("pages").delete().eq("slug", slug);
  if (error) return { error: "It was not deleted. Try again." };
  await record(admin.userId, "page.deleted", "page", slug, { path: row.path, title: row.title });
  revalidatePath(row.path);
  revalidatePath("/global/content");
  return { ok: true };
}

// ------------------------------------------------------------------ history

export type Revision = { id: string; kind: string; created_at: string; who: string | null };

export async function listRevisions(slug: string): Promise<Revision[]> {
  await requireGlobal();
  const supabase = await createClient();
  const { data } = await supabase
    .from("page_revisions")
    .select("id, kind, created_at, created_by")
    .eq("slug", slug)
    .order("created_at", { ascending: false })
    .limit(60);
  const ids = [...new Set((data ?? []).map((r) => r.created_by).filter(Boolean))] as string[];
  const { data: people } = ids.length
    ? await createAdminClient().from("profiles").select("id, full_name").in("id", ids)
    : { data: [] as { id: string; full_name: string }[] };
  return (data ?? []).map((r) => ({
    id: r.id,
    kind: r.kind,
    created_at: r.created_at,
    who: (people ?? []).find((p) => p.id === r.created_by)?.full_name ?? null,
  }));
}

export async function revisionDoc(id: string): Promise<PbDoc | null> {
  await requireGlobal();
  const supabase = await createClient();
  const { data } = await supabase.from("page_revisions").select("doc").eq("id", id).maybeSingle();
  return data && isDoc(data.doc) ? data.doc : null;
}

// ------------------------------------------------------------------ templates

export type SavedTemplate = { id: string; name: string; kind: "section" | "page"; doc: PbDoc; created_at: string };

export async function listTemplates(): Promise<SavedTemplate[]> {
  await requireGlobal();
  const supabase = await createClient();
  const { data } = await supabase.from("page_templates").select("id, name, kind, doc, created_at").order("created_at", { ascending: false });
  return ((data ?? []) as SavedTemplate[]).filter((t) => isDoc(t.doc));
}

export async function saveTemplate(name: string, kind: "section" | "page", raw: unknown): Promise<Result> {
  const admin = await requireGlobal();
  const doc = checked(raw);
  if (!doc || !doc.nodes.length) return { error: "There is nothing to save." };
  if (!name.trim()) return { error: "Give the template a name." };
  const supabase = await createClient();
  const { error } = await supabase.from("page_templates").insert({ name: name.trim().slice(0, 80), kind, doc, created_by: admin.userId });
  if (error) return { error: "The template did not save." };
  return { ok: true };
}

export async function deleteTemplate(id: string): Promise<Result> {
  await requireGlobal();
  const supabase = await createClient();
  const { error } = await supabase.from("page_templates").delete().eq("id", id);
  return error ? { error: "It was not deleted." } : { ok: true };
}

// ------------------------------------------------------------------ rows for the canvas

export async function loadRows(nodes: PbNode[]): Promise<PbData> {
  await requireGlobal();
  return pbData(nodes.slice(0, 400), {});
}
