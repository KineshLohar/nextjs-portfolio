import type { Metadata } from "next";

import { ProjectsPage } from "@/components/site/projects-page";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Projects by Kinesh Lohar: an AR product for property and furniture, event-driven microservices, AI tools and practice builds.",
  alternates: { canonical: "/projects" },
};

export default function Projects() {
  return <ProjectsPage />;
}
