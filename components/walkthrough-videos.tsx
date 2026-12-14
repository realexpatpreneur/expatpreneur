import type { ReactNode } from "react";
import { Ic } from "@/components/icon";
import type { Walkthrough } from "@/lib/walkthroughs";

// The walkthrough videos pinned to the top of a level on the Testing page.
// Watching the walkthrough first shows a tester what the space is for
// before they test it.
export function WalkthroughVideos({
  videos,
  extra,
}: {
  videos?: Walkthrough[];
  extra?: (v: Walkthrough) => ReactNode;
}) {
  if (!videos?.length) return null;
  return (
    <section className="wt-pin" aria-label="Walkthrough videos">
      {videos.map((v) => (
        <article className="wt-card" key={v.id}>
          <div className="wt-head">
            <span className="wt-tag">
              <Ic name="play" />
              Watch first
            </span>
            <b>{v.title}</b>
            {v.minutes ? <small>{v.minutes} minutes</small> : null}
            {extra ? <span className="wt-extra">{extra(v)}</span> : null}
          </div>
          {v.video ? (
            <video className="wt-video" controls preload="metadata" playsInline crossOrigin="anonymous" src={v.video}>
              {v.captions ? <track kind="captions" srcLang="en" label="English" src={v.captions} default /> : null}
            </video>
          ) : (
            <p className="wt-missing">The video file could not be opened. Ask the Global team to add it again.</p>
          )}
        </article>
      ))}
    </section>
  );
}
