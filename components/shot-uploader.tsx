"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Ic } from "@/components/icon";

type Shot = { path: string; url: string };

// Screenshots for a test report. They go to the private tests bucket,
// under the tester's own id, and each one is sent with the form as a path.
// Choose files, drag them in, or paste one straight from the clipboard.
export function ShotUploader({
  name = "screenshots",
  folder,
  initial = [],
  max = 12,
  disabled = false,
}: {
  name?: string;
  folder: string;
  initial?: Shot[];
  max?: number;
  disabled?: boolean;
}) {
  const [shots, setShots] = useState<Shot[]>(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const room = max - shots.length;

  async function upload(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    if (!images.length) return;
    setError(null);
    setBusy((n) => n + images.length);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You are signed out.");
      setBusy(0);
      return;
    }
    for (const file of images) {
      try {
        if (file.size > 10 * 1024 * 1024) throw new Error("big");
        const ext = (file.type.split("/")[1] || "png").replace("jpeg", "jpg");
        const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: up } = await supabase.storage.from("tests").upload(path, file, { contentType: file.type });
        if (up) throw up;
        setShots((list) => [...list, { path, url: URL.createObjectURL(file) }]);
      } catch {
        setError("A picture did not upload. Images only, each under ten megabytes.");
      } finally {
        setBusy((n) => n - 1);
      }
    }
  }

  // A pasted screenshot lands here whenever the report is on screen.
  useEffect(() => {
    if (disabled) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
      if (files.length) {
        e.preventDefault();
        void upload(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  return (
    <div className="field shots">
      <span>Screenshots</span>
      {shots.map((s) => (
        <input key={s.path} type="hidden" name={name} value={s.path} />
      ))}
      <div
        ref={zone}
        className={`shots-zone ${over ? "over" : ""}`}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (disabled) return;
          e.preventDefault();
          setOver(false);
          void upload([...e.dataTransfer.files]);
        }}
      >
        {shots.map((s, i) => (
          <figure className="shot" key={s.path}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.url} alt={`Screenshot ${i + 1}`} />
            </a>
            {disabled ? null : (
              <button
                type="button"
                className="shot-x"
                aria-label={`Remove screenshot ${i + 1}`}
                onClick={() => setShots((list) => list.filter((x) => x.path !== s.path))}
              >
                <Ic name="x" />
              </button>
            )}
          </figure>
        ))}
        {Array.from({ length: busy }, (_, i) => (
          <span className="shot shot-busy" key={`busy-${i}`}>
            Uploading
          </span>
        ))}
        {disabled || room <= 0 ? null : (
          <label className="shot-add">
            <Ic name="image" />
            <b>Add screenshots</b>
            <small>Choose, drag in, or paste</small>
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                void upload([...(e.target.files ?? [])]);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {error ? <span className="hint shots-err">{error}</span> : null}
      {!disabled ? (
        <span className="hint">Up to {max}. Press Ctrl+V or Cmd+V anywhere on this page to paste one.</span>
      ) : null}
    </div>
  );
}
