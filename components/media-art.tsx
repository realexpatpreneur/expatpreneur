import { Ic } from "@/components/icon";

// The picture for a piece in Watch and Listen: its own cover, or one drawn
// in the brand colours of its kind, with what it is and how long it runs.
// Shared by the list, the piece itself and the shows.

export const iconOf = (kind: string) => (kind === "video" ? "play" : kind === "episode" ? "mic" : "book");
export const verbOf = (kind: string) => (kind === "video" ? "Watch" : kind === "episode" ? "Listen" : "Read");

// The picture for a piece: its own cover, or one drawn in the brand
// colours of its kind, with what it is and how long it runs.
export function Art({
  item,
  big = false,
}: {
  item: { kind: string; cover_url: string | null; duration: string | null };
  big?: boolean;
}) {
  return (
    <span className={`wl-art wl-${item.kind}${item.cover_url ? " wl-photo" : ""}${big ? " wl-big" : ""}`}>
      {item.cover_url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={item.cover_url} alt="" />
      ) : (
        <span className="wl-mark">EP</span>
      )}
      <span className="wl-badge">
        <Ic name={iconOf(item.kind)} />
      </span>
      {item.duration ? <span className="wl-dur">{item.duration}</span> : null}
    </span>
  );
}
