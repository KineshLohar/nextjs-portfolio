import Image, { type StaticImageData } from "next/image";

import heroTall from "@/content/stills/hero-tall.avif";
import heroTallStart from "@/content/stills/hero-tall-start.avif";
import heroWide from "@/content/stills/hero-wide.avif";
import heroWideStart from "@/content/stills/hero-wide-start.avif";

type Stills = Record<"wide" | "wideStart" | "tall" | "tallStart", StaticImageData>;

const stills: Record<"hero", Stills> = {
  hero: { wide: heroWide, wideStart: heroWideStart, tall: heroTall, tallStart: heroTallStart },
};

const phone = "(max-width: 39.99rem)";
/** Whoever will get the live scene starts with its first frame. Everyone else gets the finished picture. */
const live = "(scripting: enabled) and (prefers-reduced-motion: no-preference)";

/**
 * The place of a 3D scene on the page. The server sends a still picture.
 * When the live scene runs, the director lays its canvas over the still, with the same view in the same place.
 */
export function SceneSlot({ scene, eager, className = "" }: { scene: keyof typeof stills; eager?: boolean; className?: string }) {
  const { wide, wideStart, tall, tallStart } = stills[scene];
  return (
    <div data-scene={scene} aria-hidden="true" className={className}>
      <picture>
        <source data-start media={`${live} and ${phone}`} srcSet={tallStart.src} />
        <source data-start media={live} srcSet={wideStart.src} />
        <source media={phone} srcSet={tall.src} />
        <Image
          src={wide}
          alt=""
          // Already an AVIF of the right size.
          unoptimized
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          className="size-full object-contain"
        />
      </picture>
    </div>
  );
}
