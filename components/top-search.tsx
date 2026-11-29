"use client";

import { useEffect, useRef } from "react";
import { Ic } from "@/components/icon";

// The search box at the top of every workspace page. It is a real form:
// typing and pressing Enter opens the search with what was typed. A slash,
// pressed anywhere outside a field, puts the cursor in it.
export function TopSearch({ action, placeholder }: { action: string; placeholder: string }) {
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      field.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form className="cmd" action={action} role="search">
      <Ic name="search" />
      <input
        ref={field}
        name="q"
        type="search"
        placeholder={placeholder}
        aria-label="Search"
        autoComplete="off"
        enterKeyHint="search"
      />
      <em aria-hidden="true">/</em>
    </form>
  );
}
