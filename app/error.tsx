"use client";

import { useEffect } from "react";
import Link from "next/link";

// A page whose script file could not be fetched: a dropped connection, or
// a new version of the site published while the page was open. Loading
// the page again fixes both.
function isLoadFailure(error: Error) {
  return (
    error.name === "ChunkLoadError" ||
    /loading (css )?chunk|failed to load chunk|dynamically imported module|importing a module script failed|failed to fetch/i.test(
      error.message ?? ""
    )
  );
}

// When something goes wrong the navigation stays, so nobody is stranded.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const loadFailure = isLoadFailure(error);

  useEffect(() => {
    if (!loadFailure) return;
    // Reload once by itself. If that also fails, the page below stays up
    // rather than reloading for ever.
    try {
      const key = `ep-reloaded:${location.pathname}${location.search}`;
      const last = Number(sessionStorage.getItem(key) ?? 0);
      if (Date.now() - last > 60_000) {
        sessionStorage.setItem(key, String(Date.now()));
        location.reload();
      }
    } catch {
      // Storage refused: leave the choice to the person.
    }
  }, [loadFailure]);

  const reference = error.digest ?? (error.name && error.name !== "Error" ? error.name : null);

  return (
    <div className="pub">
      <section style={{ maxWidth: 560, margin: "0 auto", padding: "88px 16px 96px", textAlign: "center" }}>
        <h1 style={{ margin: 0 }}>{loadFailure ? "This page did not finish loading" : "Something went wrong here"}</h1>
        <p className="intro" style={{ margin: "14px auto 0", maxWidth: "52ch", textAlign: "center" }}>
          {loadFailure
            ? "Part of the page could not be fetched, usually because the connection dropped or the site was just updated. Loading it again fixes it."
            : "The page did not load. Trying again usually works. If it keeps happening, tell the build team what you were doing."}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 26 }}>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => (loadFailure ? location.reload() : reset())}
          >
            {loadFailure ? "Load it again" : "Try again"}
          </button>
          <Link className="btn btn-ghost" href="/">
            Back to the start
          </Link>
        </div>
        {reference ? (
          <p className="muted small" style={{ marginTop: 18 }}>
            Reference {reference}
          </p>
        ) : null}
      </section>
    </div>
  );
}
