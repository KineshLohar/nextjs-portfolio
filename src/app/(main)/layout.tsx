import Script from "next/script";
import { Suspense } from "react";

import { PageMotion } from "@/components/site/page-motion";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { MatterHost } from "@/matter/host";
import { Loader } from "@/matter/loader";
import "@/matter/matter.css";

/** Google Tag Manager, as Google writes it. The first line of the queue starts its page view triggers. */
const tagManager = "GTM-5ZGQTJ8P";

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
        <Script id="gtm">
          {`window.dataLayer=window.dataLayer||[];dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=${tagManager}";document.head.appendChild(s);`}
        </Script>
      )}
    </>
  );
}
