"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Ic } from "@/components/icon";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

// ------------------------------------------------------------------ tone

let audio: AudioContext | null = null;

// Browsers only let a page make sound after the person has touched it
// once, so the sound is readied on the first tap or key press.
function readyAudio() {
  if (typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audio && Ctx) audio = new Ctx();
    if (audio?.state === "suspended") void audio.resume();
  } catch {
    // No sound on this browser. The pop-up still shows.
  }
}

// A short two-note chime, drawn rather than loaded, so there is no file to
// fetch and it sounds the same everywhere.
export function playTone(soft = false) {
  if (!audio) return;
  try {
    const now = audio.currentTime;
    const notes = soft ? [[988, 0]] : [[784, 0], [1175, 0.13]];
    for (const [freq, at] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + at);
      gain.gain.exponentialRampToValueAtTime(soft ? 0.08 : 0.18, now + at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.32);
      osc.connect(gain).connect(audio.destination);
      osc.start(now + at);
      osc.stop(now + at + 0.34);
    }
  } catch {
    // Sound is a nicety. Nothing depends on it.
  }
}

// ------------------------------------------------------------------ push

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    return (await navigator.serviceWorker.getRegistration("/")) ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
  } catch {
    return null;
  }
}

async function pushSubscription() {
  const reg = await registration();
  return reg && "pushManager" in reg ? reg.pushManager.getSubscription() : null;
}

async function subscribePush() {
  const reg = await registration();
  if (!reg || !("pushManager" in reg) || !VAPID) return false;
  try {
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) }));
    const res = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sub.toJSON()),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function unsubscribePush() {
  const sub = await pushSubscription();
  if (!sub) return;
  await fetch("/api/push", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  }).catch(() => null);
  await sub.unsubscribe().catch(() => null);
}

// Turned off on this device by the member, which stops the device
// notifications here. The tone and pop-up inside an open page stay.
const OFF = "ep-alerts-off";
const offHere = () => {
  try {
    return localStorage.getItem(OFF) === "1";
  } catch {
    return false;
  }
};
const setOffHere = (off: boolean) => {
  try {
    if (off) localStorage.setItem(OFF, "1");
    else localStorage.removeItem(OFF);
  } catch {
    // Remembered for this visit only.
  }
};

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true;

// ------------------------------------------------------------------ listener

type Toast = { id: string; title: string; body: string | null; link: string | null };

// Mounted once in the workspace. Listens for this member's notifications as
// they are written and, for a message, sounds the tone and shows who wrote.
export function MessageAlerts({ memberId }: { memberId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const where = useRef(pathname);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    where.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const wake = () => readyAudio();
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    // Keeps the service worker in place, so a push can land with the app closed.
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && !offHere()) {
      void registration().then(async () => {
        if (VAPID && !(await pushSubscription())) await subscribePush();
      });
    }
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`alerts-${memberId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `profile_id=eq.${memberId}` },
        async (payload) => {
          const row = payload.new as { id: string; kind: string; title: string; body: string | null; link: string | null };
          const path = where.current ?? "";
          if (path.startsWith("/messages") || path === "/notifications") router.refresh();
          if (row.kind !== "message") return;

          // Several open tabs hear the same message. One of them speaks,
          // the one in front if there is one.
          const visible = document.visibilityState === "visible";
          if (!visible) await new Promise((r) => setTimeout(r, 400));
          const key = `ep-alert-${row.id}`;
          try {
            if (localStorage.getItem(key)) return;
            localStorage.setItem(key, "1");
            setTimeout(() => localStorage.removeItem(key), 60000);
          } catch {
            // Without storage every tab may chime, which is only noisy.
          }

          const reading = visible && row.link === path;
          if (reading) {
            playTone(true);
            return;
          }
          playTone();

          if (visible) {
            setToasts((list) => [...list.slice(-2), row]);
            setTimeout(() => setToasts((list) => list.filter((t) => t.id !== row.id)), 7000);
          } else if (typeof Notification !== "undefined" && Notification.permission === "granted" && !offHere()) {
            // With push on, the service worker shows this one instead.
            if (VAPID && (await pushSubscription())) return;
            const reg = await registration();
            const options = {
              body: row.body ?? "",
              icon: "/icons/icon-192.png",
              badge: "/icons/badge-96.png",
              tag: row.link ?? "message",
              data: { url: row.link ?? "/messages" },
            };
            if (reg) await reg.showNotification(row.title, options).catch(() => null);
            else new Notification(row.title, options);
          }
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [memberId, router]);

  if (!toasts.length) return null;
  return (
    <div className="ma-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <Link
          key={t.id}
          className="ma-toast"
          href={t.link ?? "/messages"}
          onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}
        >
          <span className="ma-ic">
            <Ic name="chat" />
          </span>
          <span className="ma-t">
            <b>{t.title}</b>
            {t.body ? <small>{t.body}</small> : null}
          </span>
          <span className="ma-go">Reply</span>
        </Link>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ switch

type AlertState = "loading" | "unsupported" | "ios-home" | "denied" | "off" | "on";

// Turning alerts on for this device. Asking for permission has to come
// from a tap, so it is a button rather than something the page does.
export function AlertsSwitch({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<AlertState>("loading");
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(() => {
    if (!compact || typeof window === "undefined") return false;
    try {
      return Boolean(localStorage.getItem("ep-alerts-later"));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    (async () => {
      if (isIos() && !isStandalone()) return setState("ios-home");
      if (typeof Notification === "undefined" || !("serviceWorker" in navigator)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      if (Notification.permission !== "granted" || offHere()) return setState("off");
      if (VAPID && !(await pushSubscription())) return setState("off");
      setState("on");
    })();
  }, []);

  async function turnOn() {
    setBusy(true);
    readyAudio();
    const answer = await Notification.requestPermission();
    if (answer === "granted") {
      setOffHere(false);
      await registration();
      if (VAPID) await subscribePush();
      playTone();
      setState("on");
    } else {
      setState(answer === "denied" ? "denied" : "off");
    }
    setBusy(false);
  }

  async function turnOff() {
    setBusy(true);
    setOffHere(true);
    await unsubscribePush();
    setState("off");
    setBusy(false);
  }

  if (compact) {
    if (hidden || state === "loading" || state === "on" || state === "unsupported" || state === "denied") return null;
    return (
      <div className="ma-bar">
        <Ic name="bell" />
        <span>
          {state === "ios-home"
            ? "For alerts on iPhone, add ExpatPreneurs to your Home Screen: Share, then Add to Home Screen."
            : "Hear a tone and get a notification when someone writes."}
        </span>
        {state === "off" ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={turnOn} disabled={busy}>
            Turn on
          </button>
        ) : null}
        <button
          type="button"
          className="ma-x"
          aria-label="Not now"
          onClick={() => {
            setHidden(true);
            try {
              localStorage.setItem("ep-alerts-later", "1");
            } catch {
              // Comes back next time, which is fine.
            }
          }}
        >
          <Ic name="x" />
        </button>
      </div>
    );
  }

  const line: Record<AlertState, string> = {
    loading: "Checking this device.",
    unsupported: "This browser cannot show alerts. Messages still arrive here and by email.",
    "ios-home": "On iPhone and iPad, alerts work once ExpatPreneurs is on your Home Screen. Open the Share menu, choose Add to Home Screen, then open it from there and turn alerts on.",
    denied: "Alerts are blocked for this site. Allow notifications for expatpreneur.vercel.app in your browser's site settings, then come back here.",
    off: "A tone and a notification on this device when someone writes to you, even with the app closed. While the app is open you still hear the tone.",
    on: "On for this device. You hear a tone and get a notification when someone writes to you.",
  };

  return (
    <div className="panel ma-panel">
      <span className={`ma-ic ${state === "on" ? "on" : ""}`}>
        <Ic name="bell" />
      </span>
      <div className="ma-panel-t">
        <h3>Message alerts on this device</h3>
        <p className="muted small">{line[state]}</p>
      </div>
      <div className="ma-panel-act">
        {state === "off" ? (
          <button type="button" className="btn btn-primary" onClick={turnOn} disabled={busy}>
            {busy ? "Turning on" : "Turn on"}
          </button>
        ) : null}
        {state === "on" ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={() => { readyAudio(); playTone(); }}>
              Play the tone
            </button>
            <button type="button" className="btn btn-ghost" onClick={turnOff} disabled={busy}>
              Turn off
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
