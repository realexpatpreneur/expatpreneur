"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/access";
import { slugify, zonedToUtc } from "@/lib/events";
import { offerThePlaceOn } from "@/app/events/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";
import { sendEmail, sendEmailToMember, url, emailReady } from "@/lib/email";
import { platformOf } from "@/lib/meeting";
import { whenText, placeText } from "@/lib/events";
import { record } from "@/lib/audit";
import { refundTicketsFor } from "@/app/upgrade/actions";

export type EventFormState = { error?: string };

function audienceFrom(formData: FormData) {
  const visibility = String(formData.get("visibility") ?? "private");
  const choice = String(formData.get("audience") ?? "village");

  if (visibility === "public") {
    return { visibility, audience: "global", audience_id: null };
  }
  if (choice.startsWith("circle:")) {
    return { visibility, audience: "circle", audience_id: choice.slice(7) };
  }
  if (choice === "global") {
    return { visibility, audience: "global", audience_id: null };
  }
  return { visibility, audience: "village", audience_id: choice.slice(8) || null };
}

// Telling the people who are coming. Used when something moves and when an
// event is called off, which are the two moments a member cannot find out
// by themselves.
async function tellTheGuests(
  eventId: string,
  slug: string,
  title: string,
  heading: string,
  lines: string[]
) {
  const service = createAdminClient();

  const { data: guests } = await service
    .from("event_registrations")
    .select("profile_id")
    .eq("event_id", eventId)
    .in("status", ["confirmed", "pending", "waitlist"]);

  for (const guest of guests ?? []) {
    if (!guest.profile_id) continue;

    await notify(guest.profile_id, "event", heading, lines[0], `/events/${slug}`);

    const { data: person } = await service
      .from("profiles")
      .select("email")
      .eq("id", guest.profile_id)
      .maybeSingle();

    await sendEmailToMember(
      guest.profile_id,
      "events",
      person?.email ?? null,
      `${heading}: ${title}`,
      heading,
      lines,
      { label: "Open the event", href: url(`/events/${slug}`) }
    );
  }
}

export async function saveEvent(
  _prev: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  if (!title || !date || !time) {
    return { error: "A title, a date and a time are needed." };
  }

  const { audience, audience_id, visibility } = audienceFrom(formData);
  // The Village it belongs to: chosen on the form, and one this admin can
  // run. Without a choice, the Village it is for, or the admin's own. It
  // used to be the admin's own Village for anything open beyond one
  // Village, so a public evening in Paris was filed under Dubai.
  const chosenVillage = String(formData.get("village_id") ?? "");
  const villageId =
    chosenVillage && (admin.isGlobal || admin.villageIds.includes(chosenVillage))
      ? chosenVillage
      : audience === "village" && audience_id
        ? audience_id
        : admin.homeVillageId ?? admin.villageIds[0] ?? null;

  // The time typed is the time in the event's own zone.
  const zone = String(formData.get("timezone") ?? "Asia/Dubai");
  const startsAt = zonedToUtc(date, time, zone);
  const endTime = String(formData.get("end_time") ?? "");
  const endsAt = endTime ? zonedToUtc(date, endTime, zone) : null;

  const venue = String(formData.get("venue") ?? "").trim();

  const capacity = Number(formData.get("capacity") || 0);
  const visitorPlaces = Number(formData.get("visitor_places") || 0);
  if (!Number.isInteger(capacity) || capacity < 1) {
    return { error: "Capacity needs to be at least 1." };
  }
  if (!Number.isInteger(visitorPlaces) || visitorPlaces < 0 || visitorPlaces > capacity) {
    return { error: "Places for visiting members need to be between 0 and the capacity." };
  }
  if (endsAt && endsAt <= startsAt) {
    return { error: "The end time needs to be after the start time." };
  }

  // In person, online or both, as chosen on the form. Without the choice
  // (an older form), pasting a link is what makes it online, as before.
  const attendChoice = String(formData.get("attend") ?? "");
  const onlineUrlRaw = String(formData.get("online_url") ?? "").trim();
  if (onlineUrlRaw && !/^https?:\/\//i.test(onlineUrlRaw)) {
    return { error: "The joining link needs to start with https://" };
  }
  const attend =
    attendChoice === "online" || attendChoice === "hybrid" || attendChoice === "in_person"
      ? attendChoice
      : onlineUrlRaw || venue.toLowerCase() === "online"
        ? "online"
        : "in_person";
  if (attend === "hybrid" && (!venue || venue.toLowerCase() === "online")) {
    return { error: "An event in the room and online needs the venue's name." };
  }
  const onlineUrl = attend === "in_person" ? "" : onlineUrlRaw;
  const isOnline = attend !== "in_person";

  const row = {
    title,
    description: String(formData.get("description") ?? "").trim() || null,
    cover_url: String(formData.get("cover_url") ?? "").trim() || null,
    starts_at: startsAt,
    ends_at: endsAt,
    timezone: String(formData.get("timezone") ?? "Asia/Dubai"),
    venue: attend === "online" ? "Online" : venue || null,
    address: String(formData.get("address") ?? "").trim() || null,
    online_url: onlineUrl || null,
    release_hours: Number(formData.get("release_hours") ?? 48),
    is_online: isOnline,
    visibility,
    audience,
    audience_id,
    village_id: villageId,
    tier: String(formData.get("tier") ?? "all"),
    requires_approval: Boolean(formData.get("requires_approval")),
    show_guest_list: Boolean(formData.get("show_guest_list")),
    capacity,
    visitor_places: visitorPlaces,
    price_cents: Math.round(Number(formData.get("price") ?? 0) * 100),
    // Empty means members pay the same as everybody else.
    member_price_cents:
      String(formData.get("member_price") ?? "").trim() === ""
        ? null
        : Math.round(Number(formData.get("member_price")) * 100),
    currency: String(formData.get("currency") ?? "AED"),
    refund_policy: String(formData.get("refund_policy") ?? "48h"),
    reminders: {
      week: Boolean(formData.get("remind_week")),
      day: Boolean(formData.get("remind_day")),
      hour: Boolean(formData.get("remind_hour")),
      changes: Boolean(formData.get("remind_changes")),
      thanks: Boolean(formData.get("remind_thanks")),
    },
    status: String(formData.get("status") ?? "published"),
  };

  // The host used to be rewritten to whoever pressed Save, on every save,
  // so a second admin opening an event to fix a typo quietly took it over
  // and nobody was told. The label on the reminders said "When the time,
  // place or host changes", and the host could not be compared because it
  // always matched the person saving. It is set when the event is created
  // and left alone after that.
  if (id) {
    // What it looked like before, so the guests can be told what moved.
    const [{ data: beforeBase }, { data: beforeDetails }] = await Promise.all([
      supabase
        .from("events")
        .select("slug, title, starts_at, ends_at, timezone, venue, status, reminders")
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("event_details")
        .select("address, online_url")
        .eq("id", id)
        .maybeSingle(),
    ]);

    const before = beforeBase
      ? {
          ...beforeBase,
          address: beforeDetails?.address ?? null,
          online_url: beforeDetails?.online_url ?? null,
        }
      : null;

    const { error } = await supabase.from("events").update(row).eq("id", id);
    if (error) return { error: error.message };

    if (before) {
      const calledOff =
        before.status !== "cancelled" && row.status === "cancelled";
      // Compared as moments: the database writes "+00:00" and the form
      // "Z", so comparing the text said the time had moved on every save,
      // and every guest was emailed "Something has changed" whenever
      // anybody fixed a typo.
      const moved =
        new Date(before.starts_at).getTime() !== new Date(row.starts_at).getTime() ||
        (before.venue ?? "") !== (row.venue ?? "") ||
        (before.address ?? "") !== (row.address ?? "") ||
        (before.online_url ?? "") !== (row.online_url ?? "");

      if (calledOff) {
        await record(admin.userId, "event.cancelled", "event", id, { title });
        await refundTicketsFor(id);
        await tellTheGuests(id, before.slug, title, "This event is off", [
          "The host has called it off. Nothing is expected of you.",
          "If you paid for a ticket, the refund follows automatically.",
        ]);
      } else if (moved && (before.reminders as Record<string, boolean>)?.changes) {
        await tellTheGuests(id, before.slug, title, "Something has changed", [
          "The time or the place has moved.",
          whenText({ starts_at: row.starts_at, ends_at: row.ends_at, timezone: row.timezone }),
          row.venue ?? "See the event page.",
        ]);
      }
    }

    await recordPlatform(supabase, [id], platformOf(onlineUrl));
    revalidatePath("/admin/events");
    redirect(`/admin/events/${id}?done=saved`);
  }

  // A repeating event is one event per date, sharing a series_id, so each
  // date keeps its own guests and can be changed on its own (0101).
  const repeat = String(formData.get("repeat") ?? "none");
  const times = Math.min(Math.max(Number(formData.get("repeat_times") || 1), 1), 12);
  const dates = repeat !== "none" && times > 1 ? repeatDates(date, repeat, times) : [date];
  const seriesId = dates.length > 1 ? crypto.randomUUID() : null;

  const rows = dates.map((d) => ({
    ...row,
    starts_at: zonedToUtc(d, time, zone),
    ends_at: endTime ? zonedToUtc(d, endTime, zone) : null,
    slug: slugify(title),
    // Whoever creates it hosts it: the page names them, and requests to
    // come go to them. Nothing set this, so no event had a host.
    host_id: admin.userId,
    ...(seriesId ? { series_id: seriesId } : {}),
  }));

  const { data: made, error } = await supabase.from("events").insert(rows).select("id, starts_at");
  const data = (made ?? []).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];

  if (error) return { error: error.message };

  await recordPlatform(supabase, (made ?? []).map((m) => m.id), platformOf(onlineUrl));
  revalidatePath("/admin/events");
  redirect(`/admin/events/${data?.id}?done=published`);
}

// Which service the link belongs to, readable by everyone (0102). Its own
// step, so saving still works before that column exists.
async function recordPlatform(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ids: string[],
  platform: string | null
) {
  if (!ids.length) return;
  try {
    await supabase.from("events").update({ online_platform: platform }).in("id", ids);
  } catch {
    // Before 0102 there is no column to write; nothing else depends on it.
  }
}

export async function decideRegistration(
  _prev: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  await requireAdmin();
  const supabase = await createClient();

  const registrationId = String(formData.get("registration_id"));
  const decision = String(formData.get("decision")) === "declined" ? "declined" : "confirmed";

  const { data: row, error } = await supabase
    .from("event_registrations")
    .update({ status: decision })
    .eq("id", registrationId)
    .select("profile_id, guest_email, guest_name")
    .maybeSingle();

  if (error) return { error: error.message };

  const eventId = String(formData.get("event_id"));
  const { data: event } = await supabase
    .from("events")
    .select("slug, title, starts_at, ends_at, timezone, venue, is_online, visibility")
    .eq("id", eventId)
    .maybeSingle();

  // The person who asked hears the answer. The form told them it would
  // arrive in their notifications, and nothing ever sent it.
  if (event && row) {
    const yes = decision === "confirmed";
    const heading = yes ? `You are in: ${event.title}` : `Not this time: ${event.title}`;
    const lines = yes
      ? [
          "The host has confirmed your place.",
          whenText(event),
          event.is_online ? "Online. The link is on the event page nearer the time." : event.venue ?? "The venue is on the event page.",
        ]
      : ["The host could not offer you a place at this one.", "There will be others, and they are on the events page."];
    try {
      if (row.profile_id) {
        await notify(row.profile_id, "event", heading, lines[0], `/events/${event.slug}`);
        const service = createAdminClient();
        const { data: person } = await service.from("profiles").select("email").eq("id", row.profile_id).maybeSingle();
        await sendEmailToMember(row.profile_id, "events", person?.email ?? null, heading, event.title, lines, {
          label: "Open the event",
          href: url(`/events/${event.slug}`),
        });
      } else if (row.guest_email) {
        await sendEmail(row.guest_email, heading, event.title, lines, {
          label: "See the event",
          href: url(`/e/${event.slug}`),
        });
      }
    } catch {
      // The decision stands either way.
    }

    // Declining somebody frees a place, and the next person waiting takes it.
    if (!yes) await offerThePlaceOn(eventId, event.slug);
  }

  revalidatePath(`/admin/events/${eventId}`);
  return {};
}

export async function checkInGuest(
  _prev: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  await requireAdmin();
  const supabase = await createClient();

  const already = formData.get("checked_in") === "1";
  const { error } = await supabase
    .from("event_registrations")
    .update({ checked_in_at: already ? null : new Date().toISOString() })
    .eq("id", String(formData.get("registration_id")));

  if (error) return { error: error.message };

  revalidatePath(`/admin/events/${String(formData.get("event_id"))}`);
  return {};
}
// The dates of a repeating event, as YYYY-MM-DD in the event's own
// calendar, starting with the first. Monthly keeps the same day of the
// month, or the last day when a month is shorter.
function repeatDates(first: string, repeat: string, times: number) {
  const [y, m, d] = first.split("-").map(Number);
  const out: string[] = [];
  for (let i = 0; i < times; i++) {
    let at: Date;
    if (repeat === "monthly") {
      const last = new Date(Date.UTC(y, m - 1 + i + 1, 0)).getUTCDate();
      at = new Date(Date.UTC(y, m - 1 + i, Math.min(d, last)));
    } else {
      at = new Date(Date.UTC(y, m - 1, d + i * (repeat === "fortnightly" ? 14 : 7)));
    }
    out.push(at.toISOString().slice(0, 10));
  }
  return out;
}

export type GuestTalkState = { error?: string; done?: string };

// Whoever runs this event: an admin of its Village or its host. Admins of
// other Villages pass requireAdmin but not this.
async function runsEvent(eventId: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("runs_event", { p_event: eventId });
  return data === true;
}

// The host writes to the guests: everyone going, the waiting list, or
// everybody registered. Members get it in their notifications and by
// email; guests without an account by email. Kept in event_messages (0103).
export async function messageGuests(_prev: GuestTalkState, formData: FormData): Promise<GuestTalkState> {
  const admin = await requireAdmin();
  const eventId = String(formData.get("event_id"));
  const audience = String(formData.get("audience") ?? "going");
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!subject || !body) return { error: "Write a subject and a message." };
  if (body.length > 4000) return { error: "Keep the message under 4,000 characters." };
  if (!["going", "waiting", "everyone"].includes(audience)) return { error: "Choose who it goes to." };
  if (!(await runsEvent(eventId))) return { error: "Only whoever runs this event can write to its guests." };

  const service = createAdminClient();
  const { data: event } = await service.from("events").select("slug, title, visibility").eq("id", eventId).maybeSingle();
  if (!event) return { error: "That event could not be found." };

  const statuses = audience === "going" ? ["confirmed"] : audience === "waiting" ? ["waitlist"] : ["confirmed", "pending", "waitlist"];
  const { data: rows } = await service
    .from("event_registrations")
    .select("profile_id, guest_email")
    .eq("event_id", eventId)
    .in("status", statuses);

  const memberIds = [...new Set((rows ?? []).map((r) => r.profile_id).filter(Boolean))] as string[];
  const { data: people } = memberIds.length
    ? await service.from("profiles").select("id, email").in("id", memberIds)
    : { data: [] as { id: string; email: string | null }[] };
  const lines = body.split(/\n{2,}/).map((l) => l.trim()).filter(Boolean);

  let sent = 0;
  for (const person of people ?? []) {
    await notify(person.id, "event", subject, `${event.title}: ${lines[0]}`.slice(0, 240), `/events/${event.slug}`);
    await sendEmailToMember(person.id, "events", person.email ?? null, subject, event.title, lines, {
      label: "Open the event",
      href: url(`/events/${event.slug}`),
    });
    sent += 1;
  }
  for (const r of rows ?? []) {
    if (r.profile_id || !r.guest_email) continue;
    await sendEmail(r.guest_email, subject, event.title, lines, {
      label: "See the event",
      href: url(event.visibility === "public" ? `/e/${event.slug}` : `/events/${event.slug}`),
    });
    sent += 1;
  }

  const { error } = await service
    .from("event_messages")
    .insert({ event_id: eventId, sender_id: admin.userId, audience, subject, body, sent_count: sent });
  if (error) return { error: "It went out, but could not be kept in the history. Run 0103." };

  await record(admin.userId, "event.message", "event", eventId, { audience, sent });
  revalidatePath(`/admin/events/${eventId}`);
  const who = sent === 1 ? "1 person" : `${sent} people`;
  return {
    done: emailReady
      ? `Sent to ${who}.`
      : `In the notifications of ${who}. Emails go out too once RESEND_API_KEY is set in Vercel.`,
  };
}

// The host invites people by email. Each address once per event; people
// already registered are skipped. Kept in event_invites (0103).
export async function inviteToEvent(_prev: GuestTalkState, formData: FormData): Promise<GuestTalkState> {
  const admin = await requireAdmin();
  const eventId = String(formData.get("event_id"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 600);
  const raw = String(formData.get("emails") ?? "");
  const emails = [...new Set(raw.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const bad = emails.filter((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  if (!emails.length) return { error: "Add at least one email address." };
  if (bad.length) return { error: `These do not look like email addresses: ${bad.slice(0, 3).join(", ")}.` };
  if (emails.length > 50) return { error: "Up to 50 addresses at a time." };
  if (!(await runsEvent(eventId))) return { error: "Only whoever runs this event can invite people to it." };
  if (!emailReady) {
    return { error: "Invitations go by email, and email is not switched on yet: RESEND_API_KEY needs setting in Vercel." };
  }

  const service = createAdminClient();
  const { data: event } = await service
    .from("events")
    .select("slug, title, starts_at, ends_at, timezone, venue, is_online, visibility, status")
    .eq("id", eventId)
    .maybeSingle();
  if (!event || event.status !== "published") return { error: "Only a published event can take invitations." };

  const [{ data: already }, { data: guests }, { data: inviter }] = await Promise.all([
    service.from("event_invites").select("email").eq("event_id", eventId).in("email", emails),
    service.from("event_registrations").select("guest_email, profiles(email)").eq("event_id", eventId),
    service.from("profiles").select("full_name").eq("id", admin.userId).maybeSingle(),
  ]);
  const skip = new Set<string>((already ?? []).map((a) => String(a.email).toLowerCase()));
  for (const g of guests ?? []) {
    if (g.guest_email) skip.add(String(g.guest_email).toLowerCase());
    const p = (Array.isArray(g.profiles) ? g.profiles[0] : g.profiles) as { email?: string } | null;
    if (p?.email) skip.add(p.email.toLowerCase());
  }
  const fresh = emails.filter((e) => !skip.has(e));
  if (!fresh.length) return { done: "Everyone on that list is already invited or registered." };

  const link = url(event.visibility === "public" ? `/e/${event.slug}` : `/events/${event.slug}`);
  const from = inviter?.full_name ?? "The host";
  for (const email of fresh) {
    await sendEmail(
      email,
      `${from} invited you: ${event.title}`,
      event.title,
      [
        `${from} would like you to come to ${event.title}.`,
        whenText(event),
        placeText(event),
        ...(note ? [note] : []),
        event.visibility === "public"
          ? "It is open to everyone, and registering takes a minute."
          : "It is for ExpatPreneurs members: sign in to register.",
      ],
      { label: "See the event", href: link }
    );
  }

  const { error } = await service
    .from("event_invites")
    .insert(fresh.map((email) => ({ event_id: eventId, email, invited_by: admin.userId })));
  if (error) return { error: "The invitations went out, but could not be kept. Run 0103." };

  await record(admin.userId, "event.invite", "event", eventId, { count: fresh.length });
  revalidatePath(`/admin/events/${eventId}`);
  const skipped = emails.length - fresh.length;
  return {
    done: `${fresh.length === 1 ? "1 invitation" : `${fresh.length} invitations`} sent${skipped ? `, ${skipped} skipped as already invited or registered` : ""}.`,
  };
}
