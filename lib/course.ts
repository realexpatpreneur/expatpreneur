// Shared pieces of the course system: the shapes the pages read, and the
// small rules more than one page needs.

// A file on a lesson. A PDF can also be shown in the lesson itself, to
// read on the page, as well as offered to download.
export type Attachment = { name: string; path?: string; url?: string; show?: boolean };

export const isPdf = (a: Attachment) => /\.pdf($|\?)/i.test(a.path ?? a.url ?? a.name);

export type OutlineLesson = {
  id: string;
  module_id: string | null;
  pos: number;
  title: string;
  kind: "lesson" | "quiz";
  minutes: number | null;
  is_preview: boolean;
  has_video: boolean;
  status: "draft" | "live";
};

export type Module = {
  id: string;
  course_id: string;
  position: number;
  title: string;
  summary: string | null;
};

export type Session = {
  id: string;
  course_id: string;
  position: number;
  title: string;
  starts_at: string;
  ends_at: string | null;
};

// Turns a link to a video into the address of its player, for the three
// services educators use. Anything else is left as a link to open.
export function videoEmbed(url: string | null | undefined): { src: string; provider: string } | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");

  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    return id ? { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, provider: "YouTube" } : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      u.searchParams.get("v") ??
      u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] ??
      null;
    return id ? { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, provider: "YouTube" } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const parts = u.pathname.split("/").filter(Boolean);
    const id = parts.find((p) => /^\d+$/.test(p));
    const hash = parts[parts.indexOf(id ?? "") + 1];
    if (!id) return null;
    const h = hash && /^[a-f0-9]+$/i.test(hash) ? `&h=${hash}` : u.searchParams.get("h") ? `&h=${u.searchParams.get("h")}` : "";
    return { src: `https://player.vimeo.com/video/${id}?dnt=1${h}`, provider: "Vimeo" };
  }
  if (host === "loom.com") {
    const id = u.pathname.match(/^\/(?:share|embed)\/([a-z0-9]+)/i)?.[1];
    return id ? { src: `https://www.loom.com/embed/${id}`, provider: "Loom" } : null;
  }
  return null;
}

export function minutesText(total: number) {
  if (!total) return "";
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function money(cents: number, currency = "EUR") {
  return (cents / 100).toLocaleString("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
}

export function whenText(iso: string, endIso?: string | null) {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const end = endIso
    ? new Date(endIso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })
    : null;
  return `${day}, ${time}${end ? ` to ${end}` : ""} GMT`;
}
