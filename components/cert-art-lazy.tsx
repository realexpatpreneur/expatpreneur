"use client";

import dynamic from "next/dynamic";

// The engraved parts are drawn in the browser only (see cert-art.tsx).
export const Seal = dynamic(() => import("./cert-art").then((m) => m.Seal), { ssr: false });
export const Frame = dynamic(() => import("./cert-art").then((m) => m.Frame), { ssr: false });
export const Watermark = dynamic(() => import("./cert-art").then((m) => m.Watermark), { ssr: false });
