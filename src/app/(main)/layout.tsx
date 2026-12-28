import { PageMotion } from "@/components/site/page-motion";
import { SceneCanvas } from "@/components/site/scene-canvas";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter />
      <SceneCanvas />
      <PageMotion />
    </>
  );
}
