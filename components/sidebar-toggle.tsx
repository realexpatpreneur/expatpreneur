"use client";

import { useEffect, useSyncExternalStore } from "react";

// Folds the workspace sidebar away, for when the page needs the room.
// The choice is remembered, so it stays folded between pages.

const KEY = "ep-side";
const EVENT = "ep-side-change";

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "shut";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function SidebarToggle() {
  // The server always draws it open; the browser then reads the choice.
  const shut = useSyncExternalStore(subscribe, read, () => false);

  useEffect(() => {
    document.querySelector(".mapp")?.classList.toggle("side-shut", shut);
  }, [shut]);

  const flip = () => {
    try {
      window.localStorage.setItem(KEY, shut ? "open" : "shut");
    } catch {
      // A browser that refuses storage still gets the toggle for this page.
      document.querySelector(".mapp")?.classList.toggle("side-shut", !shut);
    }
    window.dispatchEvent(new Event(EVENT));
  };

  return (
    <button
      type="button"
      className="sidefold"
      onClick={flip}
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
