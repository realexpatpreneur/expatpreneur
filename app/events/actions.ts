"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";
import { sendTemplate, sendEmail, url } from "@/lib/email";
import { whenText, placeText } from "@/lib/events";

export type RegisterState = { error?: string; done?: string };

// A member registering for themselves, or coming back after cancelling.
// The database decides where they land (0100): the waiting list when the
// event is full, a pending place when the host approves people or the
// event is paid, a confirmed place otherwise. The form only says whether
// they asked for the waiting list; it no longer says what status to take.
export async function registerForEvent(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const slug = String(formData.get("slug"));
  if (!user) redirect(`/login?next=/events/${slug}`);

  const eventId = String(formData.get("event_id"));
  const isVisitor = formData.get("is_visitor") === "1";
  const note = String(formData.get("note") ?? "").trim() || null;
  const dietary = String(formData.get("dietary") ?? "").trim() || null;

  const { data: event } = await supabase
    .from("events")
    // online_url is served by event_details, to whoever is confirmed once
    // release_hours has come round. A confirmation goes out the moment
    // somebody registers, usually well before that, so it points at the
    // page rather than carrying the link.
    .select("title, starts_at, ends_at, timezone, venue, is_online, host_id, village_id, reminders, requires_approval, price_cents, member_price_cents")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) return { error: "That event could not be found." };

  // What to ask for. The database has the last word (0100), and this asks
  // for the same thing, so the answer is right either way.
  const asked =
    formData.get("waiting_list") === "1"
      ? "waitlist"
      : event.requires_approval || (event.price_cents > 0 && event.member_price_cents !== 0)
        ? "pending"
        : "confirmed";

  // Somebody who cancelled comes back on the same row.
  const { data: standing } = await supabase
    .from("event_registrations")
    .select("id, status")
    .eq("event_id", eventId)
    .eq("profile_id", user.id)
    .maybeSingle();

  if (standing && standing.status !== "cancelled") {
    return {
      error:
        standing.status === "declined"
          ? "The host has already answered this one."
          : "You are already on the list for this event.",
    };
  }

  const { data: saved, error } = standing
    ? await supabase
        .from("event_registrations")
        .update({ status: asked, note, dietary })
        .eq("id", standing.id)
        .select("status")
        .maybeSingle()
    : await supabase
        .from("event_registrations")
        .insert({ event_id: eventId, profile_id: user.id, is_visitor: isVisitor, status: asked, note, dietary })
        .select("status")
        .maybeSingle();

  if (error || !saved) {
    const said = error?.message ?? "";
    return {
      error: /full|already happened|not taking/i.test(said)
        ? said
        : "That registration was refused. This event is not open to you.",
    };
  }

  const status = saved.status as "confirmed" | "pending" | "waitlist";

  if (status === "pending") {
    // A request waits for whoever runs the event, so they are told. The
    // host when there is one; otherwise the Village's Local Admins.
    try {
      const service = createAdminClient();
      const { data: asking } = await service
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      let toTell: string[] = event.host_id ? [event.host_id] : [];
      if (!toTell.length && event.village_id) {
        const { data: admins } = await service
          .from("member_roles")
          .select("profile_id")
          .eq("role", "local_admin")
          .eq("scope", "village")
          .eq("scope_id", event.village_id)
          .is("ended_at", null);
        toTell = (admins ?? []).map((a) => a.profile_id as string);
      }

      for (const id of toTell.filter((id) => id !== user.id)) {
        await notify(
          id,
          "event",
          `${asking?.full_name ?? "Somebody"} asked to come`,
          `${event.title ?? "Your event"} is waiting on your answer.`,
          `/admin/events`
        );
      }
    } catch {
      // The registration stands either way.
    }
  }

  revalidatePath(`/events/${slug}`);

  if (status === "waitlist") return { done: "waiting" };

  const { data: profile } = await supabase
    .from("member_records")
    .select("email, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.email) {
    const reminders = (event.reminders ?? {}) as { day?: boolean; hour?: boolean };
    const reminderLine =
      status !== "confirmed"
        ? null
        : reminders.day && reminders.hour
          ? "A reminder comes the day before and an hour before it starts."
          : reminders.day
            ? "A reminder comes the day before."
            : reminders.hour
              ? "A reminder comes an hour before it starts."
              : null;
    const statusLine =
      status === "pending"
        ? "Your request is with the host, who will confirm your place."
        : "Your place is confirmed.";
    const where = event.is_online
      ? `${placeText(event)}. The link appears on the event page nearer the time.`
      : event.venue ?? "The venue is on the event page.";

    // Through the template, so the Global team's wording is the wording
    // that goes out. The text below is only used if the template has
    // been deleted.
    await sendTemplate(
      "event_registration",
      profile.email,
      {
        title: event.title,
        when: whenText(event),
        where,
        status: statusLine,
        link: url(`/events/${slug}`),
      },
      {
        subject: status === "pending" ? `Request sent: ${event.title}` : `You are going: ${event.title}`,
        title: event.title,
        lines: [statusLine, whenText(event), where, ...(reminderLine ? [reminderLine] : [])],
        action: { label: "Open the event", href: url(`/events/${slug}`) },
      }
    );
  }

  return { done: status };
}

// A place that comes free goes to whoever has waited longest, and they are
// told rather than left to notice.
export async function offerThePlaceOn(eventId: string, slug: string) {
  const service = createAdminClient();

  const { data: event } = await service
    .from("events")
    .select("id, title, capacity, starts_at, ends_at, timezone, venue, address, is_online, online_url")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) return;

  const { count: taken } = await service
    .from("event_registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .eq("status", "confirmed");

  if ((taken ?? 0) >= event.capacity) return;

  const { data: next } = await service
    .from("event_registrations")
    .select("id, profile_id")
    .eq("event_id", eventId)
    .eq("status", "waitlist")
    .order("created_at")
    .limit(1)
    .maybeSingle();

  if (!next?.profile_id) return;

  await service
    .from("event_registrations")
    .update({ status: "confirmed" })
    .eq("id", next.id);

  await notify(
    next.profile_id,
    "event",
    `A place came free: ${event.title}`,
    "You were next on the list, and you are in.",
    `/events/${slug}`
  );

  const { data: person } = await service
    .from("profiles")
    .select("email, full_name")
    .eq("id", next.profile_id)
    .maybeSingle();

  if (person?.email) {
    await sendEmail(
      person.email,
      `A place came free: ${event.title}`,
      "You are in",
      [
        `${person.full_name.split(" ")[0]}, somebody gave up their place and you were next.`,
        whenText(event),
        [
          event.venue && event.venue.toLowerCase() !== "online" ? `${event.venue ?? ""} ${event.address ?? ""}`.trim() : null,
          event.is_online ? `Online: ${event.online_url ?? "the link is on the event page."}` : null,
        ]
          .filter(Boolean)
          .join(". ") || "The venue is on the event page.",
        "If you can no longer make it, cancel so the next person gets it.",
      ],
      { label: "Open the event", href: url(`/events/${slug}`) }
    );
  }
}

export async function cancelRegistration(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const slug = String(formData.get("slug"));
  if (!user) redirect(`/login?next=/events/${slug}`);

  const eventId = String(formData.get("event_id"));

  const { error } = await supabase
    .from("event_registrations")
    .update({ status: "cancelled" })
    .eq("event_id", eventId)
    .eq("profile_id", user.id);

  if (error) return { error: error.message };

  await offerThePlaceOn(eventId, slug);

  revalidatePath(`/events/${slug}`);
  return { done: "cancelled" };
}

// Anyone, on or off the platform, for a public event. The database
// decides where they land, as for members (0100).
export async function registerAsGuest(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const supabase = await createClient();
  const name = String(formData.get("guest_name") ?? "").trim();
  const email = String(formData.get("guest_email") ?? "").trim();
  if (!name || !email) return { error: "Your name and email are needed." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email address does not look right." };

  const eventId = String(formData.get("event_id"));
  const { data: rules } = await supabase
    .from("events")
    .select("requires_approval, price_cents")
    .eq("id", eventId)
    .maybeSingle();
  if (!rules) return { error: "That event could not be found." };

  const { error } = await supabase.from("event_registrations").insert({
    event_id: eventId,
    guest_name: name,
    guest_email: email,
    guest_company: String(formData.get("guest_company") ?? "").trim() || null,
    guest_city: String(formData.get("guest_city") ?? "").trim() || null,
    guest_hopes: String(formData.get("guest_hopes") ?? "").trim() || null,
    status: rules.requires_approval || rules.price_cents > 0 ? "pending" : "confirmed",
  });

  if (error) {
    const said = error.message ?? "";
    return {
      error: /full|already happened|not taking/i.test(said)
        ? said
        : "That did not go through. You may already be registered with that address.",
    };
  }

  // A visitor cannot read the row back, so the site's own reader does.
  const service = createAdminClient();
  const { data: row } = await service
    .from("event_registrations")
    .select("status")
    .eq("event_id", eventId)
    .eq("guest_email", email)
    .maybeSingle();
  const status = (row?.status ?? "confirmed") as "confirmed" | "pending" | "waitlist";

  const slug = String(formData.get("slug"));
  const { data: event } = await supabase
    .from("events")
    // Never the link here. This address came from a public form and
    // nothing has verified that the person typing it owns it, so sending
    // the Zoom room to it hands the room to anybody who knows somebody
    // else's address.
    .select("title, starts_at, ends_at, timezone, venue, is_online")
    .eq("id", eventId)
    .maybeSingle();

  if (event) {
    const first = name.split(" ")[0];
    const opening =
      status === "waitlist"
        ? `Thank you, ${first}. The event is full, so you are on the waiting list. If a place comes free, it is yours and we will write.`
        : status === "pending"
          ? `Thank you, ${first}. The host confirms each place and will write to you.`
          : `Thank you for registering, ${first}. Your place is confirmed.`;
    await sendEmail(
      email,
      status === "confirmed"
        ? `You are registered: ${event.title}`
        : status === "pending"
          ? `Request received: ${event.title}`
          : `On the waiting list: ${event.title}`,
      event.title,
      [
        opening,
        whenText(event),
        event.is_online
          ? `${placeText(event)}. The link follows nearer the time.`
          : event.venue ?? "The venue follows nearer the time.",
        "This event is open to everyone. Most of what ExpatPreneurs does is for members, by invitation.",
      ],
      { label: "See the event", href: url(`/e/${slug}`) }
    );
  }

  return { done: status };
}

// How it went, after the event: a rating out of five and a line or two
// (0103). A member answers from the event page; a guest without an account
// from the link in their thank-you email, which names their registration.
// One answer per registration, and only from somebody who had a place.
export async function giveFeedback(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const registrationId = String(formData.get("registration_id") ?? "");
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 2000) || null;
  if (!/^[0-9a-f-]{36}$/i.test(registrationId)) return { error: "That link is not complete." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Choose how it went, from one to five." };

  const service = createAdminClient();
  const { data: reg } = await service
    .from("event_registrations")
    .select("id, event_id, profile_id, guest_email, status, events(starts_at, ends_at, slug)")
    .eq("id", registrationId)
    .maybeSingle();
  const event = (Array.isArray(reg?.events) ? reg?.events[0] : reg?.events) as
    | { starts_at: string; ends_at: string | null; slug: string }
    | null;
  if (!reg || !event || reg.status !== "confirmed") return { error: "Feedback comes from people who had a place." };

  // A member's own registration only. A guest's link carries the id.
  if (reg.profile_id) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== reg.profile_id) return { error: "Sign in as the person who was there." };
  }

  const ended = new Date(event.ends_at ?? event.starts_at).getTime() < Date.now();
  if (!ended) return { error: "Feedback opens once the event is over." };

  const { error } = await service
    .from("event_feedback")
    .insert({ event_id: reg.event_id, registration_id: reg.id, rating, comment });
  if (error) {
    return /duplicate|unique/i.test(error.message)
      ? { done: "already" }
      : { error: "That did not save. Try again in a moment." };
  }
  revalidatePath(`/events/${event.slug}`);
  return { done: "thanks" };
}
