import { cn } from "@/lib/utils";
import type { Stop } from "@/scene/shots";
import { SceneSlot } from "../scene-slot";

/**
 * One stop in the building: text on one side, the building on the other.
 * On small screens the building sits above the text. With `follow` it stays in sight while the text scrolls.
 */
export function Floor({
  id,
  sceneFirst,
  follow,
  overStill,
  className,
  children,
}: {
  id: Stop;
  sceneFirst?: boolean;
  follow?: boolean;
  overStill?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="lg:grid lg:grid-cols-2">
      <SceneSlot
        stop={id}
        className={cn(
          "h-64 bg-night-sea sm:h-80 lg:sticky lg:top-0 lg:h-svh lg:bg-transparent",
          follow && "scene-follow",
          !sceneFirst && "lg:order-last"
        )}
      >
        {overStill}
      </SceneSlot>
      <div className={cn("gutter flex flex-col justify-center py-12 lg:min-h-svh lg:py-28", className)}>{children}</div>
    </section>
  );
}
