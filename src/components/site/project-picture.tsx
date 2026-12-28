import Image from "next/image";

import { cn } from "@/lib/utils";
import type { ProjectType } from "@/types/project.types";
import { EventFlowDiagram } from "./eventflow-diagram";

/** This saved screenshot is only 512 pixels wide. */
const smallPicture = "ai-interview-analysis";

/** A project's screenshot, or the EventFlow diagram, or nothing. */
export function ProjectPicture({
  project,
  sizes,
  eager,
  className,
}: {
  project: ProjectType;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  if (project.slug === "eventflow") return <EventFlowDiagram id="eventflow" />;
  if (!project.image) return null;

  return (
    <Image
      src={project.image}
      alt={`Screenshot of ${project.title}`}
      width={1366}
      height={655}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      className={cn("aspect-[1366/655] w-full rounded-tr-[4rem] bg-wet-stone object-cover object-top", project.slug === smallPicture && "max-w-lg", className)}
    />
  );
}
