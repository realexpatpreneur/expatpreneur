"use client";

import { useState } from "react";

// Tabs on a built page: the only widget that needs to remember anything.
export function PbTabs({ id, tabs }: { id: string; tabs: { title: string; html: string }[] }) {
  const [on, setOn] = useState(0);
  const here = Math.min(on, Math.max(0, tabs.length - 1));
  return (
    <div className="pb-tabs">
      <div className="pb-tabs-bar" role="tablist">
        {tabs.map((t, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`pbt-${id}-${i}`}
            aria-selected={i === here}
            aria-controls={`pbp-${id}-${i}`}
            className={i === here ? "on" : ""}
            onClick={() => setOn(i)}
          >
            {t.title}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`pbp-${id}-${i}`}
          aria-labelledby={`pbt-${id}-${i}`}
          hidden={i !== here}
          className="pb-tabs-panel pb-t"
          dangerouslySetInnerHTML={{ __html: t.html }}
        />
      ))}
    </div>
  );
}
