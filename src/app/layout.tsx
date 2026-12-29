import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { domain } from "@/constants/constants";
import { siteDescription, siteTitle } from "@/lib/seo";
import "./globals.css";

const anek = localFont({
  src: "../fonts/anek-latin.woff2",
  variable: "--font-anek",
  weight: "200 750",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});
/** Letters with an accent. Browsers load this file only for a page that has one. See scripts/subset-font.py. */
const accents = localFont({
  src: "../fonts/anek-accents.woff2",
  variable: "--font-accents",
  weight: "200 750",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-stretch", value: "75% 125%" },
    { prop: "unicode-range", value: "U+C0-D6, U+D8-17F" },
  ],
});

/** What a public page adds to this is in src/lib/seo.tsx. */
export const metadata: Metadata = {
  metadataBase: new URL(domain),
  title: { default: siteTitle, template: "%s | Kinesh Lohar" },
  description: siteDescription,
  verification: { google: "a03BjLVPwh2y04RlnKD-GgSxWiLZKYo1DWBpD8dK6AU" },
};

export const viewport: Viewport = { themeColor: "#141416", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${anek.variable} ${accents.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-svh antialiased">{children}</body>
    </html>
  );
}
