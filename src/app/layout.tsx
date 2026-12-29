import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { domain } from "@/constants/constants";
import { siteDescription, siteTitle } from "@/lib/seo";
import "./globals.css";

const anek = localFont({
  src: "../fonts/anek-latin.woff2",
  variable: "--font-anek",
  weight: "100 800",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});

/** What a public page adds to this is in src/lib/seo.tsx. */
export const metadata: Metadata = {
  metadataBase: new URL(domain),
  title: { default: siteTitle, template: "%s | Kinesh Lohar" },
  description: siteDescription,
  icons: { icon: "/logo.png" },
  verification: { google: "a03BjLVPwh2y04RlnKD-GgSxWiLZKYo1DWBpD8dK6AU" },
};

export const viewport: Viewport = { themeColor: "#141416", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${anek.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-svh antialiased">{children}</body>
    </html>
  );
}
