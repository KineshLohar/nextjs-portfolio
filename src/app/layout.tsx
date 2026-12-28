import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { domain, socialLinks } from "@/constants/constants";
import "./globals.css";

const anek = localFont({
  src: "../fonts/anek-latin.woff2",
  variable: "--font-anek",
  weight: "400 800",
  declarations: [{ prop: "font-stretch", value: "100% 125%" }],
});

const title = "Kinesh Lohar | Full-stack developer in Mumbai";
const description =
  "Kinesh Lohar builds SaaS platforms, dashboards and virtual tours you can shop inside. See projects, experience and contact details.";

export const metadata: Metadata = {
  metadataBase: new URL(domain),
  title: { default: title, template: "%s | Kinesh Lohar" },
  description,
  icons: { icon: "/logo.png" },
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Kinesh Lohar",
    images: [{ url: "/og-banner.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", site: "@kinesh_lohar", creator: "@kinesh_lohar" },
  verification: { google: "a03BjLVPwh2y04RlnKD-GgSxWiLZKYo1DWBpD8dK6AU" },
};

export const viewport: Viewport = { themeColor: "#05211f", colorScheme: "dark" };

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Kinesh Lohar",
  url: domain,
  jobTitle: "Full-stack developer",
  address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressCountry: "IN" },
  sameAs: socialLinks.map((link) => link.href),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${anek.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-svh antialiased">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      </body>
    </html>
  );
}
