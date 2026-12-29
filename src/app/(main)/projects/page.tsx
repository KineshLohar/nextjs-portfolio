import { ProjectsPage } from "@/components/site/projects-page";
import { breadcrumbs, JsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/projects",
  title: "Projects",
  description:
    "Projects by Kinesh Lohar: an AR product for property and furniture, event-driven microservices, AI tools and practice builds.",
  picture: "projects",
});

export default function Projects() {
  return (
    <>
      <ProjectsPage />
      <JsonLd graph={[breadcrumbs(["Projects", "/projects"])]} />
    </>
  );
}
