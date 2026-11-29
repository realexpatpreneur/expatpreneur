import { videoEmbed } from "@/lib/course";
import { Ic } from "@/components/icon";

// A lesson's video, playing inside the page for YouTube, Vimeo and Loom.
// Any other link is offered as a button that opens it.
export function VideoEmbed({ url, title }: { url: string | null; title: string }) {
  if (!url) return null;
  const embed = videoEmbed(url);
  if (!embed) {
    return (
      <a className="btn btn-primary" href={url} target="_blank" rel="noreferrer">
        <Ic name="play" />
        Watch the video
      </a>
    );
  }
  return (
    <div className="lv-video">
      <iframe
        src={embed.src}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
