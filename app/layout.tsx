import type { Metadata } from "next";
import "./globals.css";
// Field, button and list spacing this build needs on top of the
// prototype stylesheet. Kept separate so it stays easy to read.
import "./forms.css";
// The design of the public pages, scoped so the workspaces keep theirs.
import "./design.css";
import "./workspace.css";
// The workspace shell and its type, after Circle's own app.
import "./shell.css";
import "./course.css";
// Pages made in the page builder.
import "./pb.css";
import { siteUrl, siteName, siteDescription } from "@/lib/site";
import { SiteHeader } from "@/components/site-header";
import { SignedInAsBar } from "@/components/signed-in-as-bar";

export const metadata: Metadata = {
  // Every page's own title and description hang off this one.
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s`,
  },
  description: siteDescription,
  // Added to a phone's home screen, it opens like an app, which is also
  // what an iPhone needs before it shows message alerts.
  appleWebApp: { capable: true, title: "ExpatPreneurs", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  // What a link looks like when somebody drops it into WhatsApp or
  // LinkedIn, which is how most people will first see this.
  openGraph: {
    type: "website",
    siteName,
    title: siteName,
    description: siteDescription,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: siteName,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        {/* The app router has one root layout, so a font linked here does
            load on every page; the rule is written for the pages router. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&family=Playfair+Display:ital,wght@0,600;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="app">
          <SiteHeader />
          {children}
          <SignedInAsBar />
        </div>
      </body>
    </html>
  );
}