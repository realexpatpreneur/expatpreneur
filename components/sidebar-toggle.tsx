"use client";

import { useEffect, useState } from "react";

// Folds the workspace sidebar away, for when the page needs the room.
// The choice is remembered, so it stays folded between pages.
export function SidebarToggle() {
  const [shut, setShut] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("ep-side") === "shut";
    setShut(saved);
  }, []);

  useEffect(() => {
    const app = document.querySelector(".mapp");
    if (!app) return;
    app.classList.toggle("side-shut", shut);
    try {
      window.localStorage.setItem("ep-side", shut ? "shut" : "open");
    } catch {
      // A browser that refuses storage still gets the toggle.
    }
  }, [shut]);

  return (
    <button
      type="button"
      className="sidefold"
      onClick={() => setShut(!shut)}
      title={shut ? "Show the menu" : "Hide the menu"}
      aria-label={shut ? "Show the menu" : "Hide the menu"}
    >
      {/* A panel with its left column, the usual mark for showing and
          hiding a sidebar, so it is not mistaken for a back arrow. */}
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
        <path d="M9.5 4.5v15" />
      </svg>
    </button>
  );
}