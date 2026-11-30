import type { MetadataRoute } from "next";

// Lets a member add ExpatPreneurs to their phone's home screen, which is
// also what an iPhone needs before it will show message alerts.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ExpatPreneurs Global",
    short_name: "ExpatPreneurs",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#F5F6F8",
    theme_color: "#0F1419",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
