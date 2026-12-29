import type { MetadataRoute } from "next";

import { domain } from "@/constants/constants";
import { addressOf, pagesOf } from "@/content/site";
import { getProjects } from "@/lib/data/project";

/** The filters of the project list are not here, because their canonical page is the list. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = (await getProjects()).data ?? [];
  return pagesOf({ projects }).map((page) => {
    const image = projects.find(({ slug }) => page === `projects/${slug}`)?.image;
    return { url: addressOf(page), ...(image && { images: [new URL(image, domain).href] }) };
  });
}
