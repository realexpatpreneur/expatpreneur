import { PATHS } from "@/components/icon";

// The builder's own icons, for widgets and tools the site's set does not
// draw. Anything not here falls back to the site's icons.
const MORE: Record<string, string> = {
  box: `<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17"/>`,
  heading: `<path d="M6 5v14M18 5v14M6 12h12"/>`,
  text: `<path d="M4 6h16M4 10.5h16M4 15h11M4 19.5h7"/>`,
  button: `<rect x="3" y="7.5" width="18" height="9" rx="4.5"/><path d="M8 12h8"/>`,
  iconbox: `<rect x="4" y="4" width="7" height="7" rx="2"/><path d="M4 15h16M4 19h11"/>`,
  imagebox: `<rect x="4" y="3.5" width="16" height="10" rx="2"/><path d="M4 17h16M4 20.5h10"/>`,
  steps: `<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="M11 6.5h9M11 17.5h9M6 9v6"/>`,
  counter: `<path d="M5 8.5 7.5 7v10M11 9a2.5 2.5 0 0 1 5 0c0 2.5-5 4-5 8h5M19 7v0"/>`,
  quote: `<path d="M7 8.5c-2 1-3 2.6-3 5V17h5v-5H6.5M17 8.5c-2 1-3 2.6-3 5V17h5v-5h-2.5"/>`,
  divider: `<path d="M3 12h18M7 7h10M7 17h10"/>`,
  spacer: `<path d="M12 3v6M12 15v6M9 6l3-3 3 3M9 18l3 3 3-3M4 12h16"/>`,
  gallery: `<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.5"/>`,
  accordion: `<rect x="3.5" y="4" width="17" height="5" rx="1.5"/><rect x="3.5" y="11" width="17" height="9" rx="1.5"/><path d="m15.5 6 1.5 1.2L18.5 6"/>`,
  tabs: `<path d="M3.5 20V8h6V5h5v3h6v12z"/><path d="M9.5 8h5"/>`,
  code: `<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>`,
  desktop: `<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16v4"/>`,
  tablet: `<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>`,
  undo: `<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>`,
  redo: `<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>`,
  layers: `<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>`,
  history: `<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4v4h4M12 7.5V12l3 2"/>`,
  copy: `<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>`,
  paste: `<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3.5h6v1M9 10h6M9 14h4"/>`,
  drag: `<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>`,
  up: `<path d="m6 15 6-6 6 6"/>`,
  down: `<path d="m6 9 6 6 6-6"/>`,
  parent: `<path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 7 7v4"/>`,
  save: `<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>`,
  library: `<rect x="3.5" y="4" width="7" height="16" rx="1.5"/><rect x="13.5" y="4" width="7" height="7" rx="1.5"/><rect x="13.5" y="13" width="7" height="7" rx="1.5"/>`,
  phone: `<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>`,
  dot: `<circle cx="12" cy="12" r="3.5"/>`,
  widgets: `<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M17 13.5v7M13.5 17h7"/>`,
  page: `<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12h6M9 16h6"/>`,
  publish: `<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v4.5h16V15"/>`,
};

export function PbIcon({ name, size = 18 }: { name: string; size?: number }) {
  const d = MORE[name] ?? PATHS[name] ?? PATHS.sparkle;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: d }}
    />
  );
}

export const ICON_CHOICES = Object.keys(PATHS);
