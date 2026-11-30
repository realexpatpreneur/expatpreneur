/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Ic } from "@/components/icon";
import { Logo } from "@/components/brand";
import { Av } from "@/components/bits";
import { pageToHtml } from "@/lib/markup";
import { SubscribeForm } from "@/app/media/subscribe-form";
import { ContactForm } from "@/app/contact/form";
import { ApplyForm } from "@/app/apply/form";
import { pageCss } from "@/lib/pb/styles";
import type { PbDoc, PbNode } from "@/lib/pb/types";
import type { Card, PbData } from "@/lib/pb/data";
import { PbTabs } from "./live";
import { MembershipPlans } from "@/components/design/membership-plans";
import type { Plan } from "@/components/plans";
import type { Pricing } from "@/lib/pricing";

// One page, drawn from its tree. The same code draws the public page and
// the editor's canvas, so what is built is what is published. Nothing
// here keeps state; the editor finds each node by its data-pb attribute.

type Ctx = { data: PbData; editing: boolean };

const str = (v: unknown) => (typeof v === "string" ? v : v === undefined || v === null ? "" : String(v));
const yes = (v: unknown) => v === true || v === "1" || v === "true";

// Only addresses that are safe to follow.
export function safeHref(v: unknown): string {
  const s = str(v).trim();
  if (!s) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s;
  if (s.startsWith("/") || s.startsWith("#")) return s;
  return "";
}
const safeSrc = (v: unknown) => {
  const s = str(v).trim();
  return /^(https:\/\/|http:\/\/|\/)[^\s"'<>]*$/.test(s) ? s : "";
};

function A({
  href,
  newTab,
  className,
  children,
  label,
}: {
  href: string;
  newTab?: boolean;
  className?: string;
  children: React.ReactNode;
  label?: string;
}) {
  const h = safeHref(href);
  if (!h) return <span className={className}>{children}</span>;
  if (h.startsWith("/") && !newTab)
    return (
      <Link className={className} href={h} aria-label={label}>
        {children}
      </Link>
    );
  return (
    <a className={className} href={h} aria-label={label} target={newTab ? "_blank" : undefined} rel={newTab ? "noopener" : undefined}>
      {children}
    </a>
  );
}

const Lines = ({ text }: { text: string }) => (
  <>
    {text.split("\n").map((line, i, all) => (
      <span key={i}>
        {line}
        {i < all.length - 1 ? <br /> : null}
      </span>
    ))}
  </>
);

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

function videoSrc(url: string): { kind: "frame" | "file"; src: string; thumb?: string } | null {
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return { kind: "frame", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`, thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` };
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "frame", src: `https://player.vimeo.com/video/${vm[1]}?autoplay=1` };
  if (/^https:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(u)) return { kind: "file", src: u };
  return null;
}

// A video plays only when somebody asks it to: until then it is a
// picture with a play button, inside the frame, so nothing loads from
// YouTube on page load.
function Video({ p, editing }: { p: PbNode["props"]; editing: boolean }) {
  const v = videoSrc(str(p.url));
  const ratio = str(p.ratio) || "16/9";
  if (!v)
    return (
      <div className="pb-video pb-video-empty" style={{ aspectRatio: ratio }}>
        <Ic name="video" />
        <span>Paste a YouTube or Vimeo link in the panel</span>
      </div>
    );
  const cover = safeSrc(p.cover) || v.thumb || "";
  if (v.kind === "file")
    return <video className="pb-video" style={{ aspectRatio: ratio }} src={v.src} poster={cover || undefined} controls preload="metadata" />;
  const doc = `<style>*{margin:0;padding:0}html,body{height:100%;overflow:hidden;background:#0F1419}a{display:grid;place-items:center;height:100%;background:#0F1419 center/cover url('${cover.replace(/'/g, "")}')}span{width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.92);display:grid;place-items:center;box-shadow:0 8px 30px rgba(0,0,0,.3)}span:after{content:"";margin-left:6px;border-left:22px solid #0F1419;border-top:13px solid transparent;border-bottom:13px solid transparent}</style><a href="${v.src}"><span></span></a>`;
  return (
    <iframe
      className="pb-video"
      style={{ aspectRatio: ratio, pointerEvents: editing ? "none" : undefined }}
      srcDoc={doc}
      title={str(p.title) || "Video"}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      loading="lazy"
    />
  );
}

function Cards({ items, layout, kind, editing, empty }: { items: Card[] | null; layout: string; kind: string; editing: boolean; empty?: string }) {
  if (items === null || items === undefined)
    return editing ? (
      <div className="pb-grid pb-cards">
        {[0, 1, 2].map((i) => (
          <div className="pb-card pb-skel" key={i} />
        ))}
      </div>
    ) : null;
  if (!items.length)
    return empty || editing ? <p className="pb-none">{empty || "Nothing to show yet. Rows appear here once there are some."}</p> : null;
  if (layout === "list")
    return (
      <div className="pb-rows">
        {items.map((c) => (
          <Link className="pb-row" href={c.href} key={c.href}>
            {kind === "events" && c.day ? (
              <span className="pb-date">
                <b>{c.day}</b>
                <small>{c.month}</small>
              </span>
            ) : c.image ? (
              <img className="pb-row-img" src={c.image} alt="" loading="lazy" />
            ) : null}
            <span className="pb-row-t">
              {c.tag ? <small className="pb-tag">{c.tag}</small> : null}
              <b>{c.title}</b>
              {c.meta ? <span>{c.meta}</span> : null}
            </span>
            <Arrow />
          </Link>
        ))}
      </div>
    );
  return (
    <div className={`pb-grid pb-cards pb-cards-${kind}`}>
      {items.map((c) => (
        <Link className="pb-card" href={c.href} key={c.href}>
          <span className={`pb-card-img${kind === "businesses" ? " pb-card-logo" : ""}`}>
            {c.image ? <img src={c.image} alt="" loading="lazy" /> : <Ic name={kind === "events" ? "cal" : kind === "businesses" ? "briefcase" : "image"} />}
            {kind === "events" && c.day ? (
              <span className="pb-date pb-date-on">
                <b>{c.day}</b>
                <small>{c.month}</small>
              </span>
            ) : null}
          </span>
          <span className="pb-card-b">
            {c.tag ? <small className="pb-tag">{c.tag}</small> : null}
            <b className="pb-card-t">{c.title}</b>
            {c.text ? <span className="pb-card-p">{c.text}</span> : null}
            {c.meta ? <span className="pb-card-m">{c.meta}</span> : null}
          </span>
        </Link>
      ))}
    </div>
  );
}


function Widget({ node, ctx }: { node: PbNode; ctx: Ctx }) {
  const p = node.props ?? {};
  const d = ctx.data[node.id];

  switch (node.type) {
    case "heading": {
      const Tag = (["h1", "h2", "h3", "h4", "p", "div"].includes(str(p.tag)) ? str(p.tag) : "h2") as "h2";
      const text = <Lines text={str(p.text)} />;
      return (
        <Tag className={`pb-t pb-h-${str(p.look) || "h2"}`} data-inline="text">
          {safeHref(p.link) && !ctx.editing ? <A href={str(p.link)}>{text}</A> : text}
        </Tag>
      );
    }
    case "text":
      return <div className={`pb-t pb-text pb-text-${str(p.look) || "body"}`} dangerouslySetInnerHTML={{ __html: pageToHtml(str(p.body)) }} />;
    case "button":
      return (
        <A
          href={ctx.editing ? "" : str(p.href)}
          newTab={yes(p.newTab)}
          className={`pb-btn pb-btn-${str(p.look) || "dark"} pb-btn-${str(p.size) || "md"}${yes(p.full) ? " pb-btn-full" : ""}`}
        >
          <span data-inline="label">{str(p.label)}</span>
          {yes(p.arrow) ? <Arrow /> : null}
        </A>
      );
    case "image": {
      const src = safeSrc(p.src);
      const img = src ? (
        <img src={src} alt={str(p.alt)} loading="lazy" style={{ objectFit: str(p.fit) === "contain" ? "contain" : "cover" }} />
      ) : (
        <span className="pb-img-empty">
          <Ic name="image" />
          Choose a picture in the panel
        </span>
      );
      return (
        <figure className="pb-fig">
          <div className="pb-img">{safeHref(p.link) && !ctx.editing ? <A href={str(p.link)}>{img}</A> : img}</div>
          {str(p.caption) ? <figcaption>{str(p.caption)}</figcaption> : null}
        </figure>
      );
    }
    case "icon":
      return (
        <A href={ctx.editing ? "" : str(p.link)} className={`pb-ic pb-ic-${str(p.frame) || "none"}`}>
          <Ic name={str(p.icon) || "sparkle"} />
        </A>
      );
    case "iconbox":
      return (
        <div className={`pb-ibox pb-ibox-${str(p.place) || "top"}`}>
          <span className="pb-ic pb-ic-tile">
            <Ic name={str(p.icon) || "sparkle"} />
          </span>
          <div>
            <h3 className="pb-t pb-ibox-t">{str(p.title)}</h3>
            {str(p.text) ? (
            <p className="pb-ibox-p">
              <Lines text={str(p.text)} />
            </p>
          ) : null}
          </div>
          {safeHref(p.link) && !ctx.editing ? <A className="pb-cover" href={str(p.link)} label={str(p.title)}>{null}</A> : null}
        </div>
      );
    case "imagebox": {
      const src = safeSrc(p.src);
      return (
        <div className="pb-imgbox">
          <div className="pb-img">{src ? <img src={src} alt={str(p.alt)} loading="lazy" /> : <span className="pb-img-empty"><Ic name="image" /></span>}</div>
          <h3 className="pb-t pb-ibox-t">{str(p.title)}</h3>
          {str(p.text) ? (
            <p className="pb-ibox-p">
              <Lines text={str(p.text)} />
            </p>
          ) : null}
          {safeHref(p.link) && !ctx.editing ? <A className="pb-cover" href={str(p.link)} label={str(p.title)}>{null}</A> : null}
        </div>
      );
    }
    case "list": {
      const items = (Array.isArray(p.items) ? p.items : []) as { text?: string; href?: string }[];
      return (
        <ul className={`pb-list${yes(p.inline) ? " pb-list-inline" : ""}`}>
          {items.map((it, i) => (
            <li key={i}>
              <span className="pb-ic">
                <Ic name={str(p.icon) || "check"} />
              </span>
              {safeHref(it.href) && !ctx.editing ? <A href={str(it.href)}>{str(it.text)}</A> : <span>{str(it.text)}</span>}
            </li>
          ))}
        </ul>
      );
    }
    case "steps": {
      const items = (Array.isArray(p.items) ? p.items : []) as { title?: string; text?: string }[];
      return (
        <ol className={`pb-steps pb-grid pb-steps-${str(p.layout) || "row"}`} style={str(p.layout) === "column" ? undefined : { gridTemplateColumns: `repeat(${Math.min(items.length || 1, 7)},minmax(0,1fr))` }}>
          {items.map((it, i) => (
            <li key={i}>
              <span className="pb-step-n">{i + 1}</span>
              <div>
                <h3 className="pb-t pb-ibox-t">{str(it.title)}</h3>
                {str(it.text) ? <p className="pb-ibox-p">{str(it.text)}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      );
    }
    case "counter":
      return (
        <div className="pb-count">
          <b className="pb-t">
            {str(p.prefix)}
            <span data-inline="number">{str(p.number)}</span>
            {str(p.suffix)}
          </b>
          {str(p.label) ? <span>{str(p.label)}</span> : null}
        </div>
      );
    case "quote":
      return (
        <figure className="pb-quote">
          <blockquote className="pb-t" data-inline="text">
            {str(p.text)}
          </blockquote>
          {str(p.name) ? (
            <figcaption>
              {safeSrc(p.photo) ? <img src={safeSrc(p.photo)} alt="" /> : null}
              <span>
                <b>{str(p.name)}</b>
                {str(p.role) ? <small>{str(p.role)}</small> : null}
              </span>
            </figcaption>
          ) : null}
        </figure>
      );
    case "badge":
      return (
        <span className="pb-badge pb-t">
          {yes(p.dot) ? <i /> : null}
          <span data-inline="text">{str(p.text)}</span>
        </span>
      );
    case "divider":
      return <hr className="pb-hr" style={{ borderTop: `${Math.max(1, Math.min(12, Number(p.weight) || 1))}px ${["solid", "dashed", "dotted"].includes(str(p.style)) ? str(p.style) : "solid"} ${/^#[0-9a-f]{3,8}$/i.test(str(p.colour)) ? str(p.colour) : "#E3E6EA"}` }} />;
    case "spacer":
      return <div className="pb-spacer" style={{ height: `${Math.max(0, Math.min(400, Number(p.height) || 0))}px` }} />;
    case "video":
      return <Video p={p} editing={ctx.editing} />;
    case "gallery": {
      const items = (Array.isArray(p.items) ? p.items : []) as { src?: string; alt?: string }[];
      return (
        <div className="pb-grid pb-gallery" style={{ gridTemplateColumns: `repeat(${Number(p.cols) || 3},minmax(0,1fr))` }}>
          {items.map((it, i) => (
            <figure key={i} className="pb-img" style={{ aspectRatio: str(p.ratio) || "4/3" }}>
              {safeSrc(it.src) ? <img src={safeSrc(it.src)} alt={str(it.alt)} loading="lazy" /> : <span className="pb-img-empty"><Ic name="image" /></span>}
            </figure>
          ))}
        </div>
      );
    }
    case "faces": {
      const items = (Array.isArray(p.items) ? p.items : []) as { src?: string }[];
      const size = Math.max(20, Math.min(96, Number(p.size) || 44));
      return (
        <div className="pb-faces">
          <span className="pb-faces-row">
            {items.map((it, i) => (safeSrc(it.src) ? <img key={i} src={safeSrc(it.src)} alt="" style={{ width: size, height: size }} /> : null))}
          </span>
          {str(p.text) ? <span className="pb-t">{str(p.text)}</span> : null}
        </div>
      );
    }
    case "accordion": {
      const items = (Array.isArray(p.items) ? p.items : []) as { title?: string; body?: string }[];
      return (
        <div className="pb-faq">
          {items.map((it, i) => (
            <details key={i} open={(i === 0 && yes(p.first)) || ctx.editing ? true : undefined}>
              <summary className="pb-t">
                {str(it.title)}
                <span className="pb-plus" aria-hidden="true" />
              </summary>
              <div className="pb-faq-a" dangerouslySetInnerHTML={{ __html: pageToHtml(str(it.body)) }} />
            </details>
          ))}
        </div>
      );
    }
    case "tabs": {
      const items = (Array.isArray(p.items) ? p.items : []) as { title?: string; body?: string }[];
      return <PbTabs id={node.id} tabs={items.map((it) => ({ title: str(it.title), html: pageToHtml(str(it.body)) }))} />;
    }
    case "note":
      return (
        <div className={`pb-note pb-note-${str(p.tone) || "blue"}`}>
          <Ic name="info" />
          <div>
            {str(p.title) ? <b className="pb-t">{str(p.title)}</b> : null}
            {str(p.text) ? <p>{str(p.text)}</p> : null}
          </div>
        </div>
      );
    case "map": {
      const place = str(p.place).trim();
      return place ? (
        <iframe
          className="pb-map"
          title={`Map of ${place}`}
          style={{ height: `${Math.max(160, Math.min(900, Number(p.height) || 360))}px`, pointerEvents: ctx.editing ? "none" : undefined }}
          src={`https://maps.google.com/maps?q=${encodeURIComponent(place)}&z=${Math.max(3, Math.min(18, Number(p.zoom) || 12))}&output=embed`}
          loading="lazy"
        />
      ) : (
        <div className="pb-video-empty">Type a place in the panel</div>
      );
    }
    case "embed": {
      const u = str(p.url).trim();
      return /^https:\/\/[^\s"'<>]+$/.test(u) ? (
        <iframe
          className="pb-embed"
          title={str(p.title) || "Embedded page"}
          src={u}
          style={{ height: `${Math.max(120, Math.min(1600, Number(p.height) || 480))}px`, pointerEvents: ctx.editing ? "none" : undefined }}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          loading="lazy"
        />
      ) : (
        <div className="pb-video-empty">Paste an address starting https:// in the panel</div>
      );
    }

    case "events":
    case "villages":
    case "businesses":
    case "articles":
    case "watch":
    case "courses":
    case "people":
      return <Cards items={(d as Card[] | null) ?? null} layout={str(p.layout) || "cards"} kind={node.type} editing={ctx.editing} empty={str(p.empty)} />;
    case "plans": {
      const m = (d as { plans: Plan[]; pricing: Pricing[]; seats: number | null; viewer: "visitor" | "unpaid" | "paid" | "closed" } | null) ?? null;
      if (!m) return ctx.editing ? <p className="pb-none">The plans show here. While membership is set aside they are hidden.</p> : null;
      return <MembershipPlans plans={m.plans} pricing={m.pricing} seats={m.seats} viewer={m.viewer} />;
    }
    case "stats": {
      const s = (d as Record<string, number> | null) ?? null;
      const all: [string, string][] = [
        ["members", "members"],
        ["villages", "Villages"],
        ["circles", "Circles"],
        ["events", "coming events"],
      ];
      const shown = str(p.show) === "three" ? all.slice(0, 3) : all;
      return (
        <div className="pb-grid pb-stats" style={{ gridTemplateColumns: `repeat(${shown.length},minmax(0,1fr))` }}>
          {shown.map(([k, label]) => (
            <div className="pb-count" key={k}>
              <b className="pb-t">{s ? (s[k] ?? 0).toLocaleString("en-GB") : "0"}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      );
    }
    case "newsletter":
      return (
        <div className="pb-form">
          <SubscribeForm source={str(p.source) || "page"} />
        </div>
      );
    case "apply": {
      const a = (d as { villages: { slug: string; name: string; status: string; kind: string | null }[]; chosen: string } | null) ?? null;
      return (
        <div className="pb-form">
          <ApplyForm villages={(a?.villages ?? []) as never} chosen={a?.chosen ?? ""} />
        </div>
      );
    }
    case "contact": {
      const c = (d as { villages: { slug: string; name: string }[]; kind: string; village: string } | null) ?? null;
      return (
        <div className="pb-form">
          <ContactForm kind={c?.kind ?? (str(p.kind) || "general")} villages={c?.villages ?? []} village={c?.village ?? ""} />
        </div>
      );
    }

    case "logo":
      return (
        <span className={`pb-logo${str(p.tone) === "light" ? " pb-logo-light" : ""}`}>
          <Logo href={ctx.editing ? "#" : safeHref(p.href) || "/"} alt={str(p.tone) === "light"} />
        </span>
      );
    case "menu": {
      const items = (d as { href: string; label: string; newTab: boolean }[] | null) ?? [];
      return (
        <nav className={`pb-menu pb-menu-${str(p.dir) === "column" ? "column" : "row"}${yes(p.phone) ? " pb-menu-nophone" : ""}`} aria-label={str(p.title) || "Menu"}>
          {str(p.title) ? <h4 className="pb-menu-h">{str(p.title)}</h4> : null}
          {items.map((i) => (
            <A key={`${i.href}${i.label}`} href={ctx.editing ? "" : i.href} newTab={i.newTab} className="pb-t">
              {i.label}
            </A>
          ))}
          {ctx.editing && !items.length ? <span className="pb-none">The menu is empty</span> : null}
        </nav>
      );
    }
    case "account": {
      const a = (d as { signedIn: boolean; name?: string; avatar?: string | null } | null) ?? { signedIn: false };
      return (
        <div className="pb-account">
          {yes(p.search) ? (
            <A href={ctx.editing ? "" : a.signedIn ? "/search" : "/discover"} className="pb-iconbtn pb-nophone" label="Search">
              <Ic name="search" />
            </A>
          ) : null}
          {a.signedIn ? (
            <>
              <A href={ctx.editing ? "" : "/home"} className="pb-loginlink pb-nophone">
                Home
              </A>
              <A href={ctx.editing ? "" : "/me"} label={a.name}>
                <Av name={a.name ?? "You"} className="av-sm" src={a.avatar ?? null} />
              </A>
            </>
          ) : (
            <>
              <A href={ctx.editing ? "" : "/login"} className="pb-loginlink">
                Log in
              </A>
              <A href={ctx.editing ? "" : "/apply"} className="pb-btn pb-btn-dark pb-btn-sm pb-nophone">
                {str(p.cta) || "Request your invitation"}
              </A>
            </>
          )}
        </div>
      );
    }
    case "phonemenu": {
      const a = (d as { signedIn: boolean } | null) ?? { signedIn: false };
      return (
        <A href={ctx.editing ? "" : a.signedIn ? "/more" : "/menu"} className="pb-iconbtn pb-phoneonly" label="Menu">
          <Ic name="menu" />
        </A>
      );
    }
    case "social": {
      const items = (Array.isArray(p.items) ? p.items : []) as { net?: string; href?: string }[];
      const name: Record<string, string> = { linkedin: "LinkedIn", instagram: "Instagram", youtube: "YouTube" };
      return (
        <div className="pb-social">
          {items
            .filter((it) => safeHref(it.href))
            .map((it, i) => (
              <A key={i} href={ctx.editing ? "" : str(it.href)} newTab className="pb-ic pb-ic-round" label={`ExpatPreneurs on ${name[str(it.net)] ?? "the web"}`}>
                <Ic name={str(it.net) || "globe"} />
              </A>
            ))}
          {ctx.editing && !items.filter((it) => safeHref(it.href)).length ? <span className="pb-none">Add the addresses in the panel</span> : null}
        </div>
      );
    }
    case "smallprint":
      return (
        <p className="pb-t pb-smallprint">
          &copy; {new Date().getFullYear()} <span data-inline="text">{str(p.text)}</span>
        </p>
      );
  }
  return ctx.editing ? <div className="pb-none">This widget is no longer offered.</div> : null;
}

function NodeView({ node, ctx, top }: { node: PbNode; ctx: Ctx; top?: boolean }) {
  const p = node.props ?? {};
  const anchor = str(p.anchor).replace(/[^\w-]/g, "") || undefined;
  const extra = str(p.cls).replace(/[^\w\s-]/g, "").trim();

  if (node.type === "container") {
    const Tag = (["section", "div", "header", "footer", "aside", "nav"].includes(str(p.tag)) ? str(p.tag) : top ? "section" : "div") as "section";
    const kids = node.kids ?? [];
    return (
      <Tag
        id={anchor}
        className={[
          "pb-c",
          `pb-n-${node.id}`,
          top && str(p.width) !== "full" ? "pb-boxed" : "pb-full",
          str(p.tone) === "dark" ? "pb-dark" : "",
          extra,
        ]
          .filter(Boolean)
          .join(" ")}
        data-pb={ctx.editing ? node.id : undefined}
      >
        <div className="pb-in">
          {kids.map((k) => (
            <NodeView key={k.id} node={k} ctx={ctx} />
          ))}
          {ctx.editing && !kids.length ? (
            <div className="pb-empty" data-pb-empty={node.id}>
              <span>+</span>
              Drag a widget here, or click to choose one
            </div>
          ) : null}
        </div>
        {safeHref(p.link) && !ctx.editing ? <A className="pb-cover" href={str(p.link)}>{null}</A> : null}
      </Tag>
    );
  }

  return (
    <div id={anchor} className={["pb-w", `pb-n-${node.id}`, `pb-x-${node.type}`, extra].filter(Boolean).join(" ")} data-pb={ctx.editing ? node.id : undefined}>
      <Widget node={node} ctx={ctx} />
    </div>
  );
}

export function PbRender({
  doc,
  data = {},
  editing = false,
  className = "",
}: {
  doc: PbDoc;
  data?: PbData;
  editing?: boolean;
  className?: string;
}) {
  const css = pageCss(doc.nodes, editing);
  const bg = doc.settings?.background && /^#[0-9a-f]{3,8}$/i.test(doc.settings.background) ? doc.settings.background : undefined;
  return (
    <div className={`d-page pb-root ${className}`} style={bg ? { background: bg } : undefined}>
      {css ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null}
      {doc.nodes.map((n) => (
        <NodeView key={n.id} node={n} ctx={{ data, editing }} top />
      ))}
    </div>
  );
}
