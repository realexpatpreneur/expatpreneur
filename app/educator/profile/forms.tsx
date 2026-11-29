"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveEducatorProfile, saveSignature, removeSignature, type EducatorProfileState } from "./actions";
import { createClient } from "@/lib/supabase/client";
import { Combo } from "@/components/combo";
import { COUNTRIES } from "@/lib/lists/countries";
import { LANGUAGES } from "@/lib/lists/languages";

export function EducatorProfileForm({
  profile,
  name,
}: {
  profile: {
    headline: string | null;
    about: string | null;
    teaches_in: string[];
    markets: string[];
  } | null;
  name: string;
}) {
  const [state, action, pending] = useActionState<EducatorProfileState, FormData>(
    saveEducatorProfile,
    {}
  );

  return (
    <form action={action} className="panel" style={{ maxWidth: 760 }}>
      {state.error ? <div className="flag hold">{state.error}</div> : null}
      {state.done ? <div className="flag ok">Saved.</div> : null}

      <label className="field">
        <span>Name</span>
        <input value={name} readOnly disabled />
        <span className="hint">
          Your name comes from your member profile.
        </span>
      </label>

      <label className="field">
        <span>Headline</span>
        <input
          name="headline"
          defaultValue={profile?.headline ?? ""}
          placeholder="Company setup and market entry in the Gulf"
        />
      </label>

      <label className="field">
        <span>About you</span>
        <textarea
          name="about"
          rows={4}
          defaultValue={profile?.about ?? ""}
          placeholder="What you have actually done, not what you can talk about"
        />
      </label>

      <Combo
        name="teaches_in"
        label="Languages you teach in"
        options={LANGUAGES}
        multi
        value={profile?.teaches_in ?? []}
      />

      <Combo
        name="markets"
        label="Markets you know"
        options={COUNTRIES}
        multi
        value={profile?.markets ?? []}
      />

      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}
// The educator's own signature, for the certificates of their courses.
// Uploaded straight to their folder in the private signatures bucket; the
// preview comes back through the site, which only shows it to them.
export function SignatureForm({ has }: { has: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setNote(null);
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError("Use a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > 1024 * 1024) {
      setError("That image is over 1 megabyte. A cropped signature is usually far smaller.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("signed out");
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/signature-${Date.now()}.${ext}`;
      const { error: up } = await supabase.storage.from("signatures").upload(path, file, { contentType: file.type });
      if (up) throw up;
      const result = await saveSignature(path);
      if (result.error) throw new Error(result.error);
      setVersion(Date.now());
      setNote("Saved. Certificates for your courses now carry this signature.");
      router.refresh();
    } catch {
      setError("Your signature did not upload. Try again with a PNG, JPG or WebP under 1 megabyte.");
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    setError(null);
    setNote(null);
    start(async () => {
      const result = await removeSignature();
      if (result.error) setError(result.error);
      else {
        setNote("Removed. Certificates will draw your signature from your name.");
        router.refresh();
      }
    });
  }

  return (
    <div className="panel sig-panel" style={{ maxWidth: 760 }}>
      <h3>Your signature</h3>
      <p className="muted small">
        Signed on the certificates of your courses. A clear image of your signature on a white or see-through
        background works best: PNG, JPG or WebP, under 1 megabyte. Without one, certificates draw a signature from
        your name.
      </p>

      <div className="sig-preview">
        {has ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/signature?v=${version}`} alt="Your signature" />
        ) : (
          <span className="muted small">No signature uploaded yet.</span>
        )}
        <span className="sig-preview-line" />
      </div>

      {error ? <div className="flag hold">{error}</div> : null}
      {note ? <div className="flag ok">{note}</div> : null}

      <div className="sig-do">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={upload} />
        <button className="btn btn-primary" type="button" disabled={busy || pending} onClick={() => input.current?.click()}>
          {busy ? "Uploading" : has ? "Replace signature" : "Upload your signature"}
        </button>
        {has ? (
          <button className="btn btn-ghost" type="button" disabled={busy || pending} onClick={remove}>
            {pending ? "Removing" : "Remove"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
