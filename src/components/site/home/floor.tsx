import type { LayerId } from "@/content/skills";
import { cn } from "@/lib/utils";
import { Scene } from "../building";

/**
 * One stop in the building: text on one side, the building on the other.
 * On small screens the building sits above the text.
 */
export function Floor({
  id,
  view,
  fit,
  sceneFirst,
  floors,
  className,
  children,
}: {
  id: string;
  view: string;
  fit?: string;
  sceneFirst?: boolean;
  floors?: readonly LayerId[];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="lg:grid lg:grid-cols-2">
      <div className={cn("h-64 sm:h-80 lg:h-auto", !sceneFirst && "lg:order-last")}>
        <Scene
          view={view}
          fit={fit}
          floors={floors}
          className="size-full mask-x-from-88% mask-x-to-100% mask-y-from-85% mask-y-to-100% lg:sticky lg:top-0 lg:h-svh"
        />
      </div>
      <div className={cn("gutter flex flex-col justify-center py-12 lg:min-h-svh lg:py-28", className)}>{children}</div>
    </section>
  );
}
