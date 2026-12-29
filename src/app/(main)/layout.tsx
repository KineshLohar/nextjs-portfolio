import { Suspense } from "react";

import { PageMotion } from "@/components/site/page-motion";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { MatterHost } from "@/matter/host";
import { Loader } from "@/matter/loader";
import "@/matter/matter.css";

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
    </>
  );
}
