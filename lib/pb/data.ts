import { createClient } from "@/lib/supabase/server";
import { currentMember, isPaid, hasLeft } from "@/lib/member";
import { menu, forWho } from "@/lib/menus";
import { membershipHidden, MEMBERSHIP_PATH } from "@/lib/payments";
import { whenText } from "@/lib/events";
import { walk, type PbNode } from "./types";
import { widget } from "./widgets";

// The rows the live widgets show, fetched when a page renders (and when
// the editor asks for them). Each widget gets its own, by its id.

export type PbData = Record<string, unknown>;
export type PbContext = { query?: Record<string, string | undefined> };

export type Card = {
  href: string;
  title: string;
  text?: string | null;
  image?: string | null;
  meta?: string | null;
  tag?: string | null;
  day?: string;
  month?: string;
};

// The menus written in the code, used until the Global team saves one.
export const MENU_FALLBACK: Record<string, [string, string][]> = {
  header: [
    ["/discover", "Discover"],
    ["/how-it-works", "How it works"],
    ["/membership", "Membership"],
    ["/events", "Events"],
    ["/watch", "Watch & Listen"],
  ],
  footer_explore: [
    ["/how-it-works", "How it works"],
    ["/membership", "Membership"],
    ["/members", "Members"],
    ["/events", "Events"],
    ["/apply", "Request your invitation"],
  ],
  footer_villages: [
    ["/villages", "All Villages"],
    ["/villages/suggest", "Suggest a city"],
  ],
  footer_marketplace: [
    ["/businesses", "Businesses"],
    ["/learning", "Learning"],
  ],
  footer_stories: [
    ["/media", "Media"],
    ["/watch?show=video", "Videos"],
    ["/watch?show=episode", "Podcasts"],
  ],
  footer_company: [
    ["/contact", "Contact"],
    ["/contact?kind=partnership", "Partnerships"],
    ["/contact?kind=press", "Press"],
  ],
  legal: [
    ["/legal/privacy", "Privacy"],
    ["/legal/terms", "Terms"],
    ["/legal/cookies", "Cookies"],
  ],
};

const n = (v: unknown, fallback: number, most = 24) => Math.max(1, Math.min(most, Number(v) || fallback));
const money = (cents: number, currency: string) =>
  cents
    ? (cents / 100).toLocaleString("en-GB", { style: "currency", currency: currency || "EUR", maximumFractionDigits: cents % 100 ? 2 : 0 })
    : "Free";

async function load(node: PbNode, ctx: PbContext): Promise<unknown> {
  const supabase = await createClient();
  const p = node.props ?? {};

  switch (node.type) {
    case "events": {
      let q = supabase
        .from("events")
        .select("slug, title, starts_at, ends_at, timezone, venue, is_online, cover_url, village_id")
        .eq("status", "published")
        .eq("visibility", "public")
        .gte("starts_at", new Date().toISOString())
        .order("starts_at")
        .limit(n(p.count, 3));
      if (p.village) {
        const { data: v } = await supabase.from("villages").select("id").eq("slug", String(p.village)).maybeSingle();
        if (v) q = q.eq("village_id", v.id);
      }
      const [{ data: rows }, { data: villages }] = await Promise.all([q, supabase.from("villages").select("id, name")]);
      const name = (id: string | null) => (villages ?? []).find((v) => v.id === id)?.name ?? null;
      return (rows ?? []).map((e): Card => {
        const d = new Date(e.starts_at);
        return {
          href: `/e/${e.slug}`,
          title: e.title,
          image: e.cover_url,
          meta: whenText(e),
          tag: e.is_online ? "Online" : name(e.village_id),
          text: e.is_online ? "Online" : e.venue,
          day: d.toLocaleDateString("en-GB", { day: "numeric", timeZone: e.timezone || "UTC" }),
          month: d.toLocaleDateString("en-GB", { month: "short", timeZone: e.timezone || "UTC" }),
        };
      });
    }

    case "villages": {
      const which = String(p.status ?? "public");
      const statuses = which === "open" ? ["open"] : which === "launching" ? ["launching"] : ["open", "launching", "exploring"];
      const [{ data: rows }, { data: counts }] = await Promise.all([
        supabase.from("villages").select("id, slug, name, city, country, status, summary, cover_url").in("status", statuses),
        supabase.from("village_public_counts").select("village_id, members, circles"),
      ]);
      const rank: Record<string, number> = { open: 0, launching: 1, exploring: 2 };
      return [...(rows ?? [])]
        .sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9) || a.name.localeCompare(b.name))
        .slice(0, n(p.count, 8))
        .map((v): Card => {
          const c = (counts ?? []).find((x) => x.village_id === v.id);
          return {
            href: `/villages/${v.slug}`,
            title: v.name,
            image: v.cover_url,
            text: v.summary,
            meta: [v.country, c?.members ? `${c.members} members` : null].filter(Boolean).join(", "),
            tag: v.status === "open" ? "Open" : v.status === "launching" ? "Launching soon" : "Being explored",
          };
        });
    }

    case "businesses": {
      let q = supabase
        .from("businesses")
        .select("slug, name, tagline, category, logo_url")
        .eq("public", true)
        .order("name")
        .limit(n(p.count, 6));
      if (p.category) q = q.ilike("category", String(p.category));
      const { data } = await q;
      return (data ?? []).map((b): Card => ({ href: `/businesses/${b.slug}`, title: b.name, text: b.tagline, image: b.logo_url, tag: b.category }));
    }

    case "articles": {
      let q = supabase
        .from("articles")
        .select("slug, title, standfirst, kind, cover_url, published_at")
        .eq("status", "published")
        .eq("member_only", false)
        .order("published_at", { ascending: false })
        .limit(n(p.count, 3));
      if (p.kind) q = q.eq("kind", String(p.kind));
      const { data } = await q;
      const word: Record<string, string> = { story: "Member story", guide: "Guide", note: "Note" };
      return (data ?? []).map((a): Card => ({ href: `/media/${a.slug}`, title: a.title, text: a.standfirst, image: a.cover_url, tag: word[a.kind] ?? null }));
    }

    case "watch": {
      let q = supabase
        .from("media_items")
        .select("slug, kind, title, summary, duration, cover_url, member_only")
        .not("published_at", "is", null)
        .in("kind", ["video", "episode"])
        .order("published_at", { ascending: false })
        .limit(n(p.count, 3));
      if (p.kind) q = q.eq("kind", String(p.kind));
      const { data } = await q;
      return (data ?? []).map((m): Card => ({
        href: `/watch/${m.slug}`,
        title: m.title,
        text: m.summary,
        image: m.cover_url,
        tag: m.kind === "video" ? "Video" : "Podcast",
        meta: [m.duration, m.member_only ? "Members" : null].filter(Boolean).join(", "),
      }));
    }

    case "people": {
      let q = supabase
        .from("profiles")
        .select("id, full_name, headline, business_name, avatar_url, village_id")
        .eq("public_profile", true)
        .eq("status", "active")
        .order("full_name")
        .limit(n(p.count, 8, 48));
      if (p.village) {
        const { data: v } = await supabase.from("villages").select("id").eq("slug", String(p.village)).maybeSingle();
        if (v) q = q.eq("village_id", v.id);
      }
      const [{ data }, { data: villages }] = await Promise.all([q, supabase.from("villages").select("id, name")]);
      return (data ?? []).map((m): Card => ({
        href: `/members/${m.id}`,
        title: m.full_name,
        text: m.headline || m.business_name,
        image: m.avatar_url,
        tag: (villages ?? []).find((v) => v.id === m.village_id)?.name ?? null,
      }));
    }

    case "courses": {
      const { data } = await supabase
        .from("courses")
        .select("slug, title, summary, level, duration, cover_url, price_cents, currency")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(n(p.count, 3));
      return (data ?? []).map((c): Card => ({
        href: `/learning/${c.slug}`,
        title: c.title,
        text: c.summary,
        image: c.cover_url,
        tag: c.level,
        meta: [c.duration, money(c.price_cents ?? 0, c.currency)].filter(Boolean).join(", "),
      }));
    }

    case "plans": {
      // The same plans, Village prices and founding places as the
      // Membership page, so the two can never disagree.
      if (await membershipHidden()) return null;
      const me = await currentMember();
      const viewer = !me ? "visitor" : hasLeft(me) ? "closed" : isPaid(me) ? "paid" : "unpaid";
      const [{ data: plans }, { data: pricing }] = await Promise.all([
        supabase
          .from("plans")
          .select("id, slug, name, badge, tagline, blurb, price_cents, currency, interval, features, not_included")
          .eq("active", true)
          .order("position"),
        supabase
          .from("village_pricing")
          .select("village_slug, village_name, currency, month_cents, year_cents, founding_month_cents, founding_year_cents, founding_open, founding_seats")
          .eq("plan_slug", "paid"),
      ]);
      const rates = (pricing ?? []) as { founding_seats?: number }[];
      const counts = new Set(rates.map((r) => r.founding_seats ?? 50));
      return { plans: plans ?? [], pricing: rates, seats: counts.size === 1 ? [...counts][0] : null, viewer };
    }

    case "stats": {
      const [{ data: counts }, { count: villages }, { count: events }] = await Promise.all([
        supabase.from("village_public_counts").select("members, circles"),
        supabase.from("villages").select("id", { count: "exact", head: true }).in("status", ["open", "launching"]),
        supabase.from("events").select("id", { count: "exact", head: true }).eq("status", "published").gte("starts_at", new Date().toISOString()),
      ]);
      const sum = (k: "members" | "circles") => (counts ?? []).reduce((t, c) => t + (Number(c[k]) || 0), 0);
      return { members: sum("members"), villages: villages ?? 0, circles: sum("circles"), events: events ?? 0 };
    }

    case "apply": {
      const { data } = await supabase.from("villages").select("slug, name, status, kind").in("status", ["open", "launching"]).order("name");
      return { villages: data ?? [], chosen: ctx.query?.village ?? "" };
    }

    case "contact": {
      const { data } = await supabase.from("villages").select("slug, name").order("name");
      const asked = ctx.query?.kind;
      const kind = asked && ["general", "partnership", "press"].includes(asked) ? asked : String(p.kind ?? "general");
      return { villages: data ?? [], kind, village: ctx.query?.village ?? "" };
    }

    case "menu": {
      const name = String(p.menu ?? "header");
      const [saved, member, hidden] = await Promise.all([menu(name), currentMember(), membershipHidden()]);
      const items = forWho(saved, Boolean(member)).map((i) => ({ href: i.href, label: i.label, newTab: Boolean(i.new_tab) }));
      const list = items.length ? items : (MENU_FALLBACK[name] ?? []).map(([href, label]) => ({ href, label, newTab: false }));
      return list.filter((i) => !(hidden && i.href.startsWith(MEMBERSHIP_PATH)));
    }

    case "account":
    case "phonemenu": {
      const member = await currentMember();
      return member ? { signedIn: true, name: member.full_name ?? "You", avatar: member.avatar_url ?? null } : { signedIn: false };
    }
  }
  return null;
}

// Everything the live widgets on a page need, in one go.
export async function pbData(nodes: PbNode[], ctx: PbContext = {}): Promise<PbData> {
  const live: PbNode[] = [];
  walk(nodes, (node) => {
    if (widget(node.type)?.live) live.push(node);
  });
  const rows = await Promise.all(
    live.map(async (node) => {
      try {
        return [node.id, await load(node, ctx)] as const;
      } catch {
        return [node.id, null] as const;
      }
    })
  );
  return Object.fromEntries(rows);
}
