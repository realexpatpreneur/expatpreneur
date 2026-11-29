"use client";

import { useEffect, useRef, useState } from "react";

// Reads a PDF inside the page by drawing each page, so it looks the same
// in every browser and on phones, where the built-in PDF viewers often
// show nothing or only the first page.
export function PdfReader({ src, title, protect = false }: { src: string; title: string; protect?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ pages: number; error: boolean; loading: boolean }>({
    pages: 0,
    error: false,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    const host = box.current;
    if (!host) return;

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        // The header tells the file route this is the reader in the lesson,
        // which is the only way a protected PDF is handed out.
        const doc = await pdfjs.getDocument({
          url: src,
          httpHeaders: src.startsWith("/") ? { "x-ep-reader": "1" } : undefined,
          withCredentials: src.startsWith("/"),
          disableAutoFetch: false,
        }).promise;
        if (cancelled) return;
        host.innerHTML = "";
        const width = host.clientWidth || 800;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const scale = (width - 32) / base.width;
          const view = page.getViewport({ scale: scale * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(view.width);
          canvas.height = Math.floor(view.height);
          canvas.style.width = `${Math.floor(view.width / ratio)}px`;
          canvas.style.height = `${Math.floor(view.height / ratio)}px`;
          canvas.setAttribute("aria-label", `${title}, page ${n} of ${doc.numPages}`);
          canvas.draggable = false;
          const wrap = document.createElement("div");
          wrap.className = "pdf-page";
          wrap.appendChild(canvas);
          const label = document.createElement("span");
          label.textContent = `${n} / ${doc.numPages}`;
          wrap.appendChild(label);
          host.appendChild(wrap);
          await page.render({ canvasContext: canvas.getContext("2d")!, viewport: view }).promise;
          if (n === 1 && !cancelled) setState({ pages: doc.numPages, error: false, loading: false });
        }
      } catch {
        if (!cancelled) setState({ pages: 0, error: true, loading: false });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [src, title]);

  return (
    <div
      className={`pdf-reader${protect ? " protected" : ""}`}
      onContextMenu={protect ? (e) => e.preventDefault() : undefined}
    >
      {state.loading ? <p className="pdf-note">Opening the PDF</p> : null}
      {state.error ? (
        <p className="pdf-note">
          This PDF could not be shown here.{" "}
          {protect ? (
            "Reload the page to try again."
          ) : (
            <>
              <a href={src} target="_blank" rel="noreferrer">
                Open it in a new tab
              </a>
              .
            </>
          )}
        </p>
      ) : null}
      <div ref={box} className="pdf-pages" />
    </div>
  );
}
