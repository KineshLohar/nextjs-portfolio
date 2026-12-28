import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";

import { cn } from "@/lib/utils";
import type { ProjectType } from "@/types/project.types";
import { EventFlowDiagram } from "./eventflow-diagram";

/** This saved screenshot is only 512 pixels wide. */
const smallPicture = "ai-interview-analysis";

/**
 * A project's screenshot, or the EventFlow diagram, or nothing.
 * It shares its name with the same picture on other pages, so it grows from one place to the other.
 */
export function ProjectPicture({
  project,
  sizes,
  eager,
  link,
  className,
}: {
  project: ProjectType;
  sizes: string;
  eager?: boolean;
  /** Leads to the case study. */
  link?: boolean;
  className?: string;
}) {
  const diagram = project.slug === "eventflow";
  if (!diagram && !project.image) return null;

  const picture = diagram ? (
    <EventFlowDiagram id="eventflow" />
  ) : (
    <Image
      src={project.image!}
      alt={`Screenshot of ${project.title}`}
      width={1366}
      height={655}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      className={cn("aspect-[1366/655] w-full object-cover object-top", link && "transition-transform duration-500 group-hover:scale-[1.02]")}
    />
  );

  return (
    <ViewTransition name={`picture-${project.slug}`} share="picture" default="none">
      <div
        data-picture={project.slug}
        className={cn(
          "relative overflow-hidden",
          !diagram && "rounded-tr-[4rem] bg-wet-stone",
          project.slug === smallPicture && "max-w-lg",
          className
        )}
      >
        {/* The keyboard gets the text link next to the picture instead. */}
        {link ? (
          <Link href={`/projects/${project.slug}`} tabIndex={-1} className="group block">
            {picture}
          </Link>
        ) : (
          picture
        )}
      </div>
    </ViewTransition>
  );
}
