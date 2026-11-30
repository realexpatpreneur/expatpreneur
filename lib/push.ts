import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

// The public half of the key pair is sent to browsers when they subscribe.
export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

let ready: boolean | null = null;
function configured() {
  if (ready !== null) return ready;
  const priv = process.env.VAPID_PRIVATE_KEY;
  ready = Boolean(VAPID_PUBLIC_KEY && priv);
  if (ready) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:realexpatpreneur@gmail.com",
      VAPID_PUBLIC_KEY,
      priv!
    );
  }
  return ready;
}

// Sends one alert to every device a member turned alerts on for. A device
// that has gone away (the browser was reset, the app removed) answers 404
// or 410, and its subscription is dropped. Nothing here may ever break
// the action that caused it.
export async function pushTo(
  profileId: string,
  alert: { title: string; body?: string; url?: string; tag?: string }
) {
  if (!configured()) return;
  try {
    const service = createAdminClient();
    const { data: subs } = await service
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("profile_id", profileId);
    if (!subs?.length) return;

    const payload = JSON.stringify(alert);
    const gone: string[] = [];
    const used: string[] = [];

    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload,
            { TTL: 60 * 60 * 24, urgency: "high", topic: alert.tag?.slice(0, 32).replace(/[^A-Za-z0-9_-]/g, "") || undefined }
          );
          used.push(s.id);
        } catch (err) {
          const code = (err as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) gone.push(s.id);
        }
      })
    );

    if (gone.length) await service.from("push_subscriptions").delete().in("id", gone);
    if (used.length) {
      await service
        .from("push_subscriptions")
        .update({ last_used_at: new Date().toISOString() })
        .in("id", used);
    }
  } catch {
    // A missed alert must never break the message that caused it.
  }
}
