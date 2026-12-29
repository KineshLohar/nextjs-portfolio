import type { Metadata } from "next";

import { MissingPage } from "@/components/site/missing-page";
import { ProjectsPage } from "@/components/site/projects-page";
import { filterTechs } from "@/content/skills";
import { getProjects } from "@/lib/data/project";
import { breadcrumbs, JsonLd, pageMetadata } from "@/lib/seo";

// Visitors see these pages at /projects?tech=name (see next.config.ts). Unknown names must answer 404.
export const ensureStatic = "navigation";

type Props = { params: Promise<{ tech: string }> };

async function getTechs() {
  const response = await getProjects();
  return response.success ? filterTechs(response.data) : [];
}

export async function generateStaticParams() {
  return (await getTechs()).map(({ slug }) => ({ tech: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tech } = await params;
  const current = (await getTechs()).find((item) => item.slug === tech);
  if (!current) return { title: "Page not found" };

  return pageMetadata({
    path: "/projects",
    title: `Projects with ${current.name}`,
    description: `Projects by Kinesh Lohar that use ${current.name}.`,
    picture: "projects",
  });
}

export default async function FilteredProjects({ params }: Props) {
  const { tech } = await params;
  const known = (await getTechs()).some((item) => item.slug === tech);
  if (!known) return <MissingPage />;
  return (
    <>
      <ProjectsPage tech={tech} />
      <JsonLd graph={[breadcrumbs(["Projects", "/projects"])]} />
    </>
  );
}
