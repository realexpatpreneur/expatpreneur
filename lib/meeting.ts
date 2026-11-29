// Which service a joining link belongs to, so the page can say "Join on
// Google Meet" rather than show a bare address, and say "Online, on Zoom"
// to people who cannot see the link yet. Anything not listed still works:
// it is simply called an online link.
const SERVICES: [RegExp, string][] = [
  [/(^|\.)zoom\.(us|com)$|(^|\.)zoomgov\.com$/, "Zoom"],
  [/^meet\.google\.com$/, "Google Meet"],
  [/(^|\.)teams\.(microsoft|live)\.com$/, "Microsoft Teams"],
  [/(^|\.)webex\.com$/, "Webex"],
  [/(^|\.)whereby\.com$/, "Whereby"],
  [/^meet\.jit\.si$|(^|\.)8x8\.vc$/, "Jitsi"],
  [/(^|\.)gotomeeting\.com$|(^|\.)goto\.com$/, "GoTo Meeting"],
  [/(^|\.)skype\.com$/, "Skype"],
  [/(^|\.)discord\.(gg|com)$/, "Discord"],
  [/(^|\.)streamyard\.com$/, "StreamYard"],
  [/(^|\.)riverside\.(fm|com)$/, "Riverside"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube Live"],
  [/(^|\.)vimeo\.com$/, "Vimeo"],
  [/(^|\.)linkedin\.com$/, "LinkedIn Live"],
  [/(^|\.)(x|twitter)\.com$/, "X Spaces"],
  [/(^|\.)hopin\.com$/, "Hopin"],
  [/(^|\.)airmeet\.com$/, "Airmeet"],
  [/(^|\.)luma\.com$|(^|\.)lu\.ma$/, "Luma"],
  [/(^|\.)crowdcast\.io$/, "Crowdcast"],
  [/(^|\.)livestorm\.co$/, "Livestorm"],
  [/(^|\.)bigbluebutton\.org$/, "BigBlueButton"],
  [/(^|\.)facebook\.com$|(^|\.)fb\.me$/, "Facebook Live"],
  [/(^|\.)instagram\.com$/, "Instagram Live"],
];

export function platformOf(link: string | null | undefined): string | null {
  if (!link) return null;
  try {
    const host = new URL(link).hostname.toLowerCase().replace(/^www\./, "");
    for (const [re, name] of SERVICES) if (re.test(host)) return name;
    return "Online link";
  } catch {
    return null;
  }
}

// "Join on Zoom", or "Join online" for anything unnamed.
export function joinLabel(platform: string | null | undefined) {
  return platform && platform !== "Online link" ? `Join on ${platform}` : "Join online";
}
