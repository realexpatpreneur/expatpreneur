import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, sendEmailToMember, emailReady, url } from "@/lib/email";
import { whenText, placeText } from "@/lib/events";
import { notify } from "@/lib/notify";

// Runs on a schedule. It sends each reminder once, because every send is
// recorded and checked before the next run.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  // This read `if (secret && ...)`, so with CRON_SECRET unset the guard
  // passed and the route was open to anyone on the internet who knew the
  // path. It sends every due event email. The Flodesk webhook
  // already gets this right; these two did not.
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }

  if (!emailReady) {
    return NextResponse.json({ skipped: "No email key set" });
  }

  const service = createAdminClient();
  const now = Date.now();

  const { data: events } = await service
    .from("events")
    .select("id, slug, title, starts_at, ends_at, timezone, venue, address, is_online, online_url, reminders, village_id")
    .eq("status", "published")
    // Everything from yesterday to a week out: the ones coming up, and the
    // ones just finished that owe people a thank you.
    .gte("starts_at", new Date(now - 2 * 86400000).toISOString())
    .lte("starts_at", new Date(now + 8 * 86400000).toISOString());

  let sent = 0;

  for (const event of events ?? []) {
    const hoursAway = (new Date(event.starts_at).getTime() - now) / 3600000;
    const reminders = (event.reminders ?? {}) as Record<string, boolean>;

    // Which reminder, if any, is due right now.
    let kind: string | null = null;
    if (reminders.thanks && hoursAway <= -14 && hoursAway > -40) kind = "thanks";
    else if (reminders.hour && hoursAway <= 1.5 && hoursAway > 0) kind = "hour";
    else if (reminders.day && hoursAway <= 26 && hoursAway > 22) kind = "day";
    else if (reminders.week && hoursAway <= 170 && hoursAway > 166) kind = "week";
    if (!kind) continue;

    // The thank you carries whatever is on next in that Village, which is
    // the only reason a thank you is worth sending.
    let nextUp: { title: string; slug: string } | null = null;
    if (kind === "thanks") {
      const { data: after } = await service
        .from("events")
        .select("title, slug")
        .eq("status", "published")
        .eq("village_id", event.village_id)
        .gt("starts_at", new Date(now).toISOString())
        .order("starts_at")
        .limit(1)
        .maybeSingle();
      nextUp = after ?? null;
    }

    const { data: registrations } = await service
      .from("event_registrations")
      .select("id, profile_id, guest_email, guest_name")
      .eq("event_id", event.id)
      .eq("status", "confirmed");

    for (const registration of registrations ?? []) {
      const { data: already } = await service
        .from("event_reminders_sent")
        .select("id")
        .eq("registration_id", registration.id)
        .eq("kind", kind)
        .maybeSingle();

      if (already) continue;

      let to = registration.guest_email as string | null;
      let name = registration.guest_name as string | null;

      if (registration.profile_id) {
        const { data: profile } = await service
          .from("profiles")
          .select("email, full_name")
          .eq("id", registration.profile_id)
          .maybeSingle();
        to = profile?.email ?? null;
        name = profile?.full_name ?? null;
      }

      if (!to) continue;

      // In the room, online, or both: the reminder carries whichever apply.
      const where = [
        event.venue && event.venue.toLowerCase() !== "online" ? [event.venue, event.address].filter(Boolean).join(", ") : null,
        event.is_online ? `Online: ${event.online_url ?? "the link is on the event page."}` : null,
      ]
        .filter(Boolean)
        .join(". ") || "The venue is on the event page.";

      const send = registration.profile_id
        ? (subject: string, heading: string, lines: string[], action: { label: string; href: string }) =>
            sendEmailToMember(
              registration.profile_id as string,
              "events",
              to,
              subject,
              heading,
              lines,
              action
            )
        : (subject: string, heading: string, lines: string[], action: { label: string; href: string }) =>
            sendEmail(to as string, subject, heading, lines, action);

      await send(
        kind === "thanks"
          ? `Thank you for coming: ${event.title}`
          : kind === "hour"
            ? `Starting soon: ${event.title}`
            : kind === "day"
              ? `Tomorrow: ${event.title}`
              : `Next week: ${event.title}`,
        event.title,
        kind === "thanks"
          ? [
              `${name ? `${name.split(" ")[0]}, thank` : "Thank"} you for coming to ${event.title}.`,
              "How was it? A rating and a line or two tells the host what to keep and what to change.",
              nextUp
                ? `Next in your Village: ${nextUp.title}.`
                : "The next one goes up shortly.",
            ]
          : [
              `${name ? `${name.split(" ")[0]}, a` : "A"} reminder about ${event.title}.`,
              whenText(event),
              where,
              kind === "hour"
                ? "If you can no longer make it, cancel your place so someone else can take it."
                : "See you there.",
            ],
        kind === "thanks"
          ? {
              label: "Say how it went",
              href: registration.profile_id
                ? url(`/events/${event.slug}#feedback`)
                : url(`/e/${event.slug}/feedback?r=${registration.id}`),
            }
          : { label: "Open the event", href: url(`/events/${event.slug}`) }
      );

      // Members also find the question in their notifications.
      if (kind === "thanks" && registration.profile_id) {
        await notify(
          registration.profile_id as string,
          "event",
          `How was ${event.title}?`,
          "A rating and a line or two helps the host.",
          `/events/${event.slug}#feedback`
        );
      }

      await service.from("event_reminders_sent").insert({
        event_id: event.id,
        registration_id: registration.id,
        kind,
      });

      sent += 1;
    }
  }

  return NextResponse.json({ sent });
}