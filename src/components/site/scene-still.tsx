import Image, { type StaticImageData } from "next/image";

import about from "@/content/stills/about.avif";
import contact from "@/content/stills/contact.avif";
import experience from "@/content/stills/experience.avif";
import heroTall from "@/content/stills/hero-tall.avif";
import heroTallStart from "@/content/stills/hero-tall-start.avif";
import heroWide from "@/content/stills/hero-wide.avif";
import heroWideStart from "@/content/stills/hero-wide-start.avif";
import skills from "@/content/stills/skills.avif";
import { cn } from "@/lib/utils";

const phone = "(max-width: 39.99rem)";
/** Whoever will get the live scene starts with its first frame. Everyone else gets the finished picture. The same as "live" in globals.css. */
const live = "(scripting: enabled) and (prefers-reduced-motion: no-preference) and (min-height: 30rem)";

/** The still of the hero. The director lines the live scene up with it. */
export function HeroStill({ className }: { className?: string }) {
  return (
    <picture className={className}>
      <source data-start media={`${live} and ${phone}`} srcSet={heroTallStart.src} />
      <source data-start media={live} srcSet={heroWideStart.src} />
      <source media={phone} srcSet={heroTall.src} />
      {/* Already an AVIF of the right size. */}
      <Image
        data-fit
        src={heroWide}
        alt=""
        unoptimized
        loading="eager"
        fetchPriority="high"
        className="size-full object-contain"
      />
    </picture>
  );
}

const stills: Record<"about" | "skills" | "experience" | "contact", StaticImageData> = { about, skills, experience, contact };

/** The picture of a section when there is no live scene. Where there is one, the browser does not load it. */
export function SceneStill({ scene, className }: { scene: keyof typeof stills; className?: string }) {
  return (
    <Image
      src={stills[scene]}
      alt=""
      unoptimized
      className={cn("mx-auto w-full max-w-md lg:max-w-none live:hidden", className)}
    />
  );
}
