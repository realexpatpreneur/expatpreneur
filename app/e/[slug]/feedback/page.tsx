import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PublicPage } from "@/components/public-page";
import { FeedbackForm } from "@/app/events/forms";
import { whenText } from "@/lib/events";

export const metadata = { title: "How was it?, ExpatPreneurs Global", robots: { index: false } };

// Where a guest without an account says how an event went, from the link in
// their thank-you email. The link names their registration; nothing else
// about them is shown here.
export default async function GuestFeedbackPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ r?: string }>;
}) {
  const { slug } = await params;
  const { r = "" } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(r)) notFound();

  const service = createAdminClient();
  const { data: reg } = await service
    .from("event_registrations")
    .select("id, status, profile_id, events(slug, title, starts_at, ends_at, timezone)")
    .eq("id", r)
    .maybeSingle();
  const event = (Array.isArray(reg?.events) ? reg?.events[0] : reg?.events) as
    | { slug: string; title: string; starts_at: string; ends_at: string | null; timezone: string | null }
    | null;
  if (!reg || !event || event.slug !== slug || reg.status !== "confirmed" || reg.profile_id) notFound();

  const { data: given } = await service.from("event_feedback").select("id").eq("registration_id", reg.id).maybeSingle();

  return (
    <PublicPage>
      <main className="d-page">
        <section className="d-wrap" style={{ maxWidth: 620, padding: "64px 16px 104px" }}>
          <p className="d-eyebrow">Thank you for coming</p>
          <h1 className="d-h1" style={{ marginTop: 14, fontSize: "clamp(30px,4vw,44px)" }}>{event.title}</h1>
          <p className="d-lead" style={{ marginTop: 10, fontSize: 17 }}>{whenText({ ...event, timezone: event.timezone ?? "UTC" })}</p>
          <div className="d-evreg" style={{ marginTop: 32 }}>
            <div className="d-evreg-body d-form" style={{ marginTop: 0, borderTop: 0 }}>
              {given ? (
                <p className="d-body">We already have your feedback. Thank you.</p>
              ) : (
                <FeedbackForm registrationId={reg.id} />
              )}
            </div>
          </div>
        </section>
      </main>
    </PublicPage>
  );
}
