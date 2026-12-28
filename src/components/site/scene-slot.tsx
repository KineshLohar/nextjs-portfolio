import Image from "next/image";

import hero from "@/content/stills/hero.avif";

const stills = { hero };

/**
 * The place of a 3D scene on the page. The server sends a still picture.
 * When the live scene runs, it draws the same view in the same place and the still goes away.
 */
export function SceneSlot({ scene, eager, className }: { scene: keyof typeof stills; eager?: boolean; className?: string }) {
  return (
    <div data-scene={scene} aria-hidden="true" className={className}>
      <Image
        src={stills[scene]}
        alt=""
        // Already an AVIF of the right size.
        unoptimized
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        className="scene-still size-full object-contain"
      />
    </div>
  );
}
