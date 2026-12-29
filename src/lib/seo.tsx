import type { Metadata } from "next";

import { domain, socialLinks } from "@/constants/constants";
import { certificatesOf, type Site } from "@/content/site";
import { groupSkills, skillName } from "@/content/skills";
import { descriptionLines } from "@/lib/format";
import type { ProjectType } from "@/types/project.types";

export const siteTitle = "Kinesh Lohar | Full-stack developer in Mumbai";
export const siteDescription =
  "Kinesh Lohar builds SaaS platforms, dashboards and virtual tours you can shop inside. See projects, experience and contact details.";

/** The pictures in public/share, made by scripts/share-images.mjs. Another page gets the one of the projects. */
const pictured = new Set([
  "home",
  "projects",
  "resume",
  "immarsify",
  "eventflow",
  "ai-pdf-chatbot",
  "ai-interview-analysis",
  "project-management",
  "portfolio",
  "nike-storefront",
  "discord-clone",
  "mojito-landing-page",
]);

type Page = { path: string; title: string; description: string; picture: string };

/** What the head says about one page: its address, its Markdown version and how it looks when it is shared. */
export function pageMetadata({ path, title, description, picture }: Page): Metadata {
  const home = path === "/";
  const drawn = pictured.has(picture);
  return {
    // The homepage has the default title of the layout.
    ...(!home && { title }),
    description,
    alternates: { canonical: path, types: { "text/markdown": home ? "/index.md" : `${path}.md` } },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Kinesh Lohar",
      locale: "en_GB",
      type: home ? "profile" : "website",
      images: [{ url: `/share/${drawn ? picture : "projects"}.jpg`, width: 1200, height: 630, alt: `${drawn ? title : "Projects"}, built from small blocks, with the robot K27` }],
    },
    twitter: { card: "summary_large_image", site: "@kinesh_lohar", creator: "@kinesh_lohar" },
  };
}

const personId = `${domain}/#person`;
const siteId = `${domain}/#website`;
/** The same person on every page. */
const kinesh = { "@type": "Person", "@id": personId, name: "Kinesh Lohar", url: domain };

/** Structured data for search engines. Saved texts must not be able to close the script. */
export function JsonLd({ graph }: { graph: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export const breadcrumbs = (...steps: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Home", ""], ...steps].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: domain + path })),
});

export function homeGraph({ skills, projects }: Pick<Site, "skills" | "projects">) {
  return [
    {
      ...kinesh,
      jobTitle: "Full-stack developer",
      description: siteDescription,
      address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressCountry: "IN" },
      sameAs: socialLinks.map(({ href }) => href),
      knowsAbout: groupSkills(skills, projects).flatMap(({ tools }) => tools.filter((tool) => tool.projects.length > 0).map(({ name }) => name)),
    },
    { "@type": "WebSite", "@id": siteId, name: "Kinesh Lohar", url: domain, inLanguage: "en", publisher: { "@id": personId } },
    { "@type": "ProfilePage", "@id": `${domain}/#page`, url: domain, name: "Kinesh Lohar", isPartOf: { "@id": siteId }, mainEntity: { "@id": personId } },
  ];
}

export function projectGraph(project: ProjectType) {
  const url = `${domain}/projects/${project.slug}`;
  return [
    {
      "@type": project.repoLink ? "SoftwareSourceCode" : "CreativeWork",
      "@id": `${url}#project`,
      name: project.title,
      description: project.summary ?? project.description,
      url,
      creator: kinesh,
      ...(project.image && { image: new URL(project.image, domain).href }),
      ...(project.year && { dateCreated: String(project.year) }),
      ...(project.repoLink && { codeRepository: project.repoLink }),
      keywords: project.techs.map((tech) => skillName(tech.skill)),
    },
    breadcrumbs(["Projects", "/projects"], [project.title, `/projects/${project.slug}`]),
  ];
}

export function resumeGraph({ education }: Pick<Site, "education">) {
  const credential = (item: { title: string; description: string; link: string | null }, category?: string) => {
    // Certificates are saved as "By Udemy", and degrees with their school first.
    const by = item.description.trim().match(/^By (.+?)\.?$/)?.[1];
    const issuer = category ? by : descriptionLines(item.description)[0];
    return {
      "@type": "EducationalOccupationalCredential",
      name: item.title,
      ...(category && { credentialCategory: category }),
      ...(issuer && { recognizedBy: { "@type": "Organization", name: issuer } }),
      ...(item.link && { url: item.link }),
    };
  };
  return [
    {
      ...kinesh,
      hasCredential: [...(education?.education ?? []).map((item) => credential(item)), ...certificatesOf(education).map((item) => credential(item, "certificate"))],
    },
    breadcrumbs(["Resume & education", "/resume"]),
  ];
}
