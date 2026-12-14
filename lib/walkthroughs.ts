import type { SupabaseClient } from "@supabase/supabase-js";

// Walkthrough videos pinned to the top of each level on the Testing page
// (0111). The files are private, so each comes with links signed for a
// few hours.

export type Walkthrough = {
  id: string;
  level: string;
  title: string;
  minutes: number | null;
  video: string | null;
  captions: string | null;
};

export async function walkthroughsByLevel(supabase: SupabaseClient) {
  const { data } = await supabase
    .from("walkthrough_videos")
    .select("id, level, title, minutes, video_path, captions_path")
    .order("position")
    .order("created_at");
  const rows = data ?? [];
  const paths = rows.flatMap((r) => [r.video_path as string, r.captions_path as string | null]).filter(Boolean) as string[];
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data: urls } = await supabase.storage.from("walkthroughs").createSignedUrls(paths, 60 * 60 * 4);
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl);
  }
  const out = new Map<string, Walkthrough[]>();
  for (const r of rows) {
    const list = out.get(r.level as string) ?? [];
    list.push({
      id: r.id as string,
      level: r.level as string,
      title: r.title as string,
      minutes: (r.minutes as number | null) ?? null,
      video: signed.get(r.video_path as string) ?? null,
      captions: r.captions_path ? (signed.get(r.captions_path as string) ?? null) : null,
    });
    out.set(r.level as string, list);
  }
  return out;
}
