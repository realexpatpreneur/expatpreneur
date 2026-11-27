import type { CSSProperties } from "react";

// A banner image laid behind white text, darkened enough at the bottom
// for the words on it to read. Quotes and brackets are taken out of the
// address so an odd URL cannot break out of the CSS it sits in.
export function bannerStyle(url: string | null | undefined, extra?: CSSProperties): CSSProperties | undefined {
  const clean = (url ?? "").trim().replace(/['"()\\]/g, "");
  if (!clean) return extra;
  return {
    ...extra,
    backgroundImage: `linear-gradient(180deg, rgba(15,20,25,.15) 0%, rgba(15,20,25,.8) 100%), url('${clean}')`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    color: "#FFFFFF",
  };
}

// The photograph a Circle shows until its admins upload their own. One of
// the site's pictures of members, chosen from the Circle's id so the same
// Circle always gets the same one and neighbours tend to differ.
const DEFAULT_BANNERS = [
  "/brand/members.jpg",
  "/brand/invite.jpg",
  "/brand/table.jpg",
  "/brand/cafe.jpg",
];

export function circleBanner(id: string, uploaded: string | null | undefined): string {
  if (uploaded && uploaded.trim()) return uploaded;
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return DEFAULT_BANNERS[n % DEFAULT_BANNERS.length];
}
