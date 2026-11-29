"use client";

import { useEffect, useRef, useState } from "react";

// The engraved parts of a certificate: the guilloche seal, the border band
// with its corner rosettes and line of fine print, and the faint rosette
// behind the text. They are drawn here, in the browser, because the curves
// are many thousands of points: sending them as markup would make the page
// heavy on a slow connection, while the code that draws them is small.
//
// Each certificate's seal is shaped by its own code, so no two are alike.

// The ExpatPreneurs colours: brand blue for the engraved lines, navy for
// the rules and lettering.
const INK = "#4074AE";
const DEEP = "#2C3E50";
const TAU = Math.PI * 2;

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}
const pick = <T,>(list: T[], h: number, shift: number) => list[(h >>> shift) % list.length];

// One closed curve around a centre, as a path.
function curve(r: (t: number) => number, steps: number, cx: number, cy: number) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    const radius = r(t);
    d += `${i ? "L" : "M"}${(cx + radius * Math.cos(t)).toFixed(2)} ${(cy + radius * Math.sin(t)).toFixed(2)}`;
  }
  return d + "Z";
}

type Shape = { outerK: number; lobes: number; midK: number; coreLobes: number; turn: number };

function shapeFor(code: string): Shape {
  const h = hash(code || "EP");
  return {
    outerK: pick([30, 33, 36, 39], h, 0),
    lobes: pick([6, 7, 8, 9], h, 3),
    midK: pick([28, 32, 36, 40], h, 6),
    coreLobes: pick([5, 6, 7], h, 9),
    turn: ((h >>> 12) % 360) * (Math.PI / 180),
  };
}

// The rosette, in a 240 by 240 box.
function rosette(s: Shape, parts: { core?: boolean } = {}) {
  const c = 120;
  const paths: string[] = [];
  // The outer lattice: one wave, laid round ten times a little apart.
  for (let i = 0; i < 7; i++) {
    const p = (i / 7) * TAU + s.turn;
    paths.push(curve((t) => 85 + 15 * Math.sin(s.outerK * t + p), s.outerK * 14, c, c));
  }
  // The middle band: a finer wave riding on a lobed ring.
  for (let i = 0; i < 6; i++) {
    const p = (i / 6) * TAU;
    paths.push(
      curve((t) => 43 + 8 * Math.cos(s.lobes * t + s.turn) + 9 * Math.sin(s.midK * t + p), s.midK * 14, c, c)
    );
  }
  if (parts.core !== false) {
    for (let i = 0; i < 4; i++) {
      const p = (i / 4) * TAU;
      paths.push(curve((t) => 15 + 3 * Math.cos(s.coreLobes * t) + 3 * Math.sin(16 * t + p), 260, c, c));
    }
  }
  return paths;
}

export function Seal({ code }: { code: string }) {
  const s = shapeFor(code);
  const paths = rosette(s);
  // Lettering sits in the middle of the band between the two circles: the
  // name arched over the top, the title along the bottom, both upright.
  const size = 8;
  const cap = size * 0.72;
  const mid = 111;
  const top = mid - cap / 2;
  const bottom = mid + cap / 2;
  const diamond = (x: number) => `${x},116.6 ${x + 3.2},120 ${x},123.4 ${x - 3.2},120`;
  return (
    <svg viewBox="0 0 240 240" className="cert-seal-art" role="img" aria-label="Seal of ExpatPreneurs Global">
      <defs>
        <path id={`st-${code}`} d={`M${120 - top} 120 A${top} ${top} 0 0 1 ${120 + top} 120`} />
        <path id={`sb-${code}`} d={`M${120 - bottom} 120 A${bottom} ${bottom} 0 0 0 ${120 + bottom} 120`} />
      </defs>
      <circle cx="120" cy="120" r="118.5" fill="#FFFFFF" stroke={DEEP} strokeWidth="0.9" />
      <circle cx="120" cy="120" r="116.5" fill="none" stroke={DEEP} strokeWidth="0.35" />
      <circle cx="120" cy="120" r="103.5" fill="none" stroke={DEEP} strokeWidth="0.7" />
      <g fontSize={size} fontWeight="700" letterSpacing="2.4" fill={DEEP}>
        <text>
          <textPath href={`#st-${code}`} startOffset="50%" textAnchor="middle">
            EXPATPRENEURS GLOBAL
          </textPath>
        </text>
        <text>
          <textPath href={`#sb-${code}`} startOffset="50%" textAnchor="middle">
            CERTIFICATE OF COMPLETION
          </textPath>
        </text>
      </g>
      <polygon points={diamond(120 - mid)} fill={DEEP} />
      <polygon points={diamond(120 + mid)} fill={DEEP} />
      <g fill="none" stroke={INK} strokeWidth="0.45" strokeLinejoin="round">
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <circle cx="120" cy="120" r="66" fill="none" stroke={DEEP} strokeWidth="0.7" />
    </svg>
  );
}

// The large, pale rosette behind the words.
export function Watermark({ code }: { code: string }) {
  const paths = rosette(shapeFor(code), { core: false });
  return (
    <svg viewBox="0 0 240 240" className="cert-watermark" aria-hidden="true">
      <g fill="none" stroke={INK} strokeWidth="0.35">
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

// The border: a band of interlaced waves, a rosette at each corner and a
// line of fine print that runs all the way round. It is measured to the
// certificate, so it fits whatever size the certificate is shown at.
export function Frame({ code }: { code: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const ro = new ResizeObserver(() => setSize({ w: box.offsetWidth, h: box.offsetHeight }));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // Two drawings: one measured to the certificate on screen, and one at
  // the exact size the certificate has on an A4 landscape sheet, shown only
  // in print, so the border is never stretched on paper.
  return (
    <>
      <span ref={ref} hidden />
      {size ? drawFrame(size.w, size.h, code, "s", "cert-frame cert-frame-screen") : null}
      {drawFrame(PRINT_W, PRINT_H, code, "p", "cert-frame cert-frame-print")}
    </>
  );
}

// The size of the certificate on paper: A4 landscape inside 10 mm margins,
// 277 by 190 millimetres, in CSS pixels. app/course.css prints it at this size.
const PRINT_W = 1047;
const PRINT_H = 718;

function drawFrame(
  w: number,
  h: number,
  code: string,
  key: string,
  className: string
) {
  const small = w < 600;
  const edge = small ? 7 : 12; // the outer rule
  const o = small ? 11 : 17; // where the band starts
  const bw = small ? 12 : 20; // band width
  const i = o + bw; // where the band ends
  const fine = i + (small ? 6 : 8); // the line of fine print
  const tile = small ? 13 : 18;

  const waves = (n: number) => {
    const out: string[] = [];
    for (let k = 0; k < n; k++) {
      let d = "";
      for (let s = 0; s <= 36; s++) {
        const x = -1 + (s / 36) * (tile + 2);
        const y = bw / 2 + (bw / 2 - 1.2) * Math.sin((x / tile) * TAU + (k / n) * TAU);
        d += `${s ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      out.push(d);
    }
    return out;
  };
  const wave = waves(small ? 4 : 5);
  const id = `f-${code}-${key}`;
  const strips: [string, string, number, number, number, number][] = [
    [`${id}-t`, `translate(0 ${o})`, o, o, w - 2 * o, bw],
    [`${id}-b`, `translate(0 ${h - i})`, o, h - i, w - 2 * o, bw],
    [`${id}-l`, `translate(${i} 0) rotate(90)`, o, o, bw, h - 2 * o],
    [`${id}-r`, `translate(${w - o} 0) rotate(90)`, w - i, o, bw, h - 2 * o],
  ];

  const corner = (cx: number, cy: number, key: string) => {
    const R = bw * 0.95;
    const lines: string[] = [];
    for (let k = 0; k < 6; k++) {
      const p = (k / 6) * TAU;
      lines.push(curve((t) => R * 0.58 + R * 0.3 * Math.sin(12 * t + p), 160, cx, cy));
    }
    return (
      <g key={key}>
        <circle cx={cx} cy={cy} r={R + 2} fill="#FFFFFF" stroke={DEEP} strokeWidth="0.7" />
        <circle cx={cx} cy={cy} r={R - 1} fill="none" stroke={INK} strokeWidth="0.4" />
        {lines.map((d, n) => (
          <path key={n} d={d} fill="none" stroke={INK} strokeWidth="0.4" />
        ))}
      </g>
    );
  };

  const words = `EXPATPRENEURS GLOBAL · CERTIFICATE ${code} · `;
  const repeats = Math.ceil(Math.max(w, h) / (words.length * (small ? 2.9 : 3.4))) + 1;

  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        {strips.map(([pid, transform]) => (
          <pattern key={pid} id={pid} width={tile} height={bw} patternUnits="userSpaceOnUse" patternTransform={transform}>
            {wave.map((d, n) => (
              <path key={n} d={d} fill="none" stroke={INK} strokeWidth="0.45" />
            ))}
          </pattern>
        ))}
        <path id={`${id}-ft`} d={`M${fine} ${fine}H${w - fine}`} />
        <path id={`${id}-fb`} d={`M${fine} ${h - fine + 3}H${w - fine}`} />
        <path id={`${id}-fl`} d={`M${fine} ${h - fine}V${fine}`} />
        <path id={`${id}-fr`} d={`M${w - fine} ${fine}V${h - fine}`} />
      </defs>
      <rect x={edge} y={edge} width={w - 2 * edge} height={h - 2 * edge} fill="none" stroke={DEEP} strokeWidth="1" />
      {strips.map(([pid, , x, y, sw, sh]) => (
        <rect key={pid} x={x} y={y} width={sw} height={sh} fill={`url(#${pid})`} opacity="0.85" />
      ))}
      <rect x={o} y={o} width={w - 2 * o} height={h - 2 * o} fill="none" stroke={DEEP} strokeWidth="0.7" />
      <rect x={i} y={i} width={w - 2 * i} height={h - 2 * i} fill="none" stroke={DEEP} strokeWidth="0.7" />
      <g fontSize={small ? 3.6 : 4.4} letterSpacing={small ? 0.5 : 0.7} fill={DEEP} opacity="0.7" fontWeight="600">
        {["ft", "fb", "fl", "fr"].map((side) => (
          <text key={side} dy={side === "fb" ? 0 : -1.2}>
            <textPath href={`#${id}-${side}`}>{words.repeat(repeats)}</textPath>
          </text>
        ))}
      </g>
      <rect x={fine + (small ? 4 : 5)} y={fine + (small ? 4 : 5)} width={w - 2 * fine - (small ? 8 : 10)} height={h - 2 * fine - (small ? 8 : 10)} fill="none" stroke={INK} strokeWidth="0.4" opacity="0.6" />
      {corner(o + bw / 2, o + bw / 2, "tl")}
      {corner(w - o - bw / 2, o + bw / 2, "tr")}
      {corner(o + bw / 2, h - o - bw / 2, "bl")}
      {corner(w - o - bw / 2, h - o - bw / 2, "br")}
    </svg>
  );
}
