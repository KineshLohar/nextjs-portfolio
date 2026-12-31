import Script from "next/script";
import { Suspense } from "react";

import { PageMotion } from "@/components/site/page-motion";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { MatterHost } from "@/matter/host";
import { Loader } from "@/matter/loader";
import "@/matter/matter.css";

/** Google Analytics 4. It counts a change of page on its own, through the browser's history. */
const analytics = "G-567QMMPVZ0";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Loader />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="site-main outline-none">
        {children}
      </main>
      <SiteFooter />
      {/* Both read the address, which nobody knows when the page for missing addresses is built. */}
      <Suspense>
        <PageMotion />
        <MatterHost />
      </Suspense>
      {/* Only the live site counts visitors, not previews or a developer's machine. */}
      {process.env.VERCEL_ENV === "production" && (
        <Script id="ga">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${analytics}");var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id=${analytics}";document.head.appendChild(s);`}
        </Script>
      )}
    </>
  );
}
