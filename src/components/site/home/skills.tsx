import Link from "next/link";

import { groupSkills } from "@/content/skills";
import { getProjects } from "@/lib/data/project";
import { getSkills } from "@/lib/data/skills";
import { SceneStill } from "../scene-still";

export async function Skills() {
  const [skills, projects] = await Promise.all([getSkills(), getProjects()]);
  if (!skills.success || !projects.success) return null;

  return (
    <section id="skills" aria-labelledby="skills-title" className="chapter chapter-right">
      <SceneStill scene="skills" />
      <div data-beat="skills" className="beat">
        <h2 id="skills-title" className="display max-w-[10ch] text-section">
          How I build a product
        </h2>
        <p className="mt-5 max-w-[40ch] text-ink-soft">Open a layer to see the tools in it and the projects where I used them.</p>
        <div className="mt-8 border-t">
          {groupSkills(skills.data, projects.data).map((layer, i) => (
            <details key={layer.id} id={`layer-${layer.id}`} name="layer" open={i === 0} className="group border-b">
              <summary className="flex min-h-20 cursor-pointer list-none items-center gap-5 py-4">
                <span
                  aria-hidden="true"
                  className="h-2 w-9 shrink-0 rounded-full bg-input transition-colors group-open:bg-volt group-hover:bg-volt"
                />
                <span>
                  <span className="block text-2xl leading-tight font-bold">{layer.name}</span>
                  <span className="mt-1 block text-base text-ink-soft">{layer.about}</span>
                </span>
              </summary>
              <dl className="space-y-3 pt-1 pb-8 text-base sm:pl-14">
                {layer.tools
                  .filter((tool) => tool.projects.length)
                  .map((tool) => (
                    <div key={tool.name} className="sm:grid sm:grid-cols-[9rem_1fr] sm:gap-4">
                      <dt className="font-semibold">{tool.name}</dt>
                      <dd className="text-ink-soft">
                        {tool.projects.map((project, n) => (
                          <span key={project._id}>
                            {n > 0 && ", "}
                            <Link
                              href={`/projects/${project.slug}`}
                              className="underline decoration-input underline-offset-4 hover:text-ink"
                            >
                              {project.title}
                            </Link>
                          </span>
                        ))}
                      </dd>
                    </div>
                  ))}
              </dl>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
