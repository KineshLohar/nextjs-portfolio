import galleryTall from "@/content/stills/gallery-tall.avif";
import galleryWide from "@/content/stills/gallery-wide.avif";
import livingRoomTall from "@/content/stills/living-room-tall.avif";
import livingRoomWide from "@/content/stills/living-room-wide.avif";
import plantRoomTall from "@/content/stills/plant-room-tall.avif";
import plantRoomWide from "@/content/stills/plant-room-wide.avif";
import staircaseTall from "@/content/stills/staircase-tall.avif";
import staircaseWide from "@/content/stills/staircase-wide.avif";
import streetDoorTall from "@/content/stills/street-door-tall.avif";
import streetDoorWide from "@/content/stills/street-door-wide.avif";
import terraceTall from "@/content/stills/terrace-tall.avif";
import terraceWide from "@/content/stills/terrace-wide.avif";
import { cn } from "@/lib/utils";
import type { Stop } from "@/scene/shots";

const stills = {
  terrace: { tall: terraceTall, wide: terraceWide },
  "living-room": { tall: livingRoomTall, wide: livingRoomWide },
  gallery: { tall: galleryTall, wide: galleryWide },
  "plant-room": { tall: plantRoomTall, wide: plantRoomWide },
  staircase: { tall: staircaseTall, wide: staircaseWide },
  "street-door": { tall: streetDoorTall, wide: streetDoorWide },
};

/**
 * A window onto the 3D building. The server sends a still picture.
 * When the live scene runs, it draws the same shot in the same place and the still goes away.
 */
export function SceneSlot({
  stop,
  index = 0,
  project,
  fit = "cover",
  faint,
  eager,
  className,
  children,
}: {
  stop: Stop;
  /** Which doorway of the gallery. */
  index?: number;
  /** The project behind that doorway. */
  project?: string;
  fit?: "cover" | "contain";
  /** Only an outline, behind text. It never starts the live scene by itself. */
  faint?: boolean;
  eager?: boolean;
  className?: string;
  /** Drawn over the still only. */
  children?: React.ReactNode;
}) {
  const { tall, wide } = stills[stop];
  return (
    <div
      data-stop={stop}
      data-index={index}
      data-project={project}
      data-fit={fit}
      data-faint={faint}
      aria-hidden="true"
      className={cn("flex overflow-hidden", className)}
    >
      <div className={cn("scene-still relative flex-1", faint && "opacity-15")}>
        <picture>
          <source media="(min-width: 1024px)" srcSet={tall.src} width={tall.width} height={tall.height} />
          <img
            src={wide.src}
            width={wide.width}
            height={wide.height}
            alt=""
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "low" : undefined}
            decoding="async"
            className={cn("absolute inset-0 size-full", fit === "cover" ? "object-cover" : "object-contain", index % 2 === 1 && "-scale-x-100")}
          />
        </picture>
        {children}
      </div>
    </div>
  );
}
