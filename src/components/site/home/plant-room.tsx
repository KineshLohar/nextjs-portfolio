import Link from "next/link";

import { groupSkills, layers } from "@/content/skills";
import { getProjects } from "@/lib/data/project";
import { getSkills } from "@/lib/data/skills";
import { Floor } from "./floor";

export async function PlantRoom() {
  const [skills, projects] = await Promise.all([getSkills(), getProjects()]);
  if (!skills.success || !projects.success) return null;

  return (
    <Floor id="plant-room" view="60 170 680 1330" fit="xMidYMid meet" floors={layers.map((layer) => layer.id)}>
      <h2 id="plant-room-title" className="display text-section">
        What keeps it running
      </h2>
      <p className="mt-5 max-w-[60ch]">Open a layer to see the tools in it and the projects where I used them.</p>
      <div className="mt-8 max-w-2xl border-t">
        {groupSkills(skills.data, projects.data).map((layer, i) => (
          <details key={layer.id} id={`layer-${layer.id}`} name="layer" open={i === 0} className="group border-b">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-3 group-open:text-lit-window hover:text-lit-window">
              <span aria-hidden="true" className="h-7 w-5 shrink-0 rounded-tr-xl border-2 border-current group-open:bg-lit-window" />
              <span>
                <span className="block text-xl font-bold">{layer.name}</span>
                <span className="block text-base text-sea-mist">{layer.about}</span>
              </span>
            </summary>
            <dl className="space-y-3 pt-1 pb-6 pl-9 text-base">
              {layer.tools.map((tool) => (
                <div key={tool.name} className="sm:grid sm:grid-cols-[9rem_1fr] sm:gap-4">
                  <dt className="font-semibold">{tool.name}</dt>
                  <dd className="text-sea-mist">
                    {tool.projects.length
                      ? tool.projects.map((project, n) => (
                          <span key={project._id}>
                            {n > 0 && ", "}
                            <Link href={`/projects/${project.slug}`} className="underline decoration-input underline-offset-4 hover:text-lime-wash">
                              {project.title}
                            </Link>
                          </span>
                        ))
                      : "Not in a project shown here"}
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
    </Floor>
  );
}
