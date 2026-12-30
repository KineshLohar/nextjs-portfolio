import "server-only";

import snapshot from "@/content/snapshot";
import connectDB from "@/db/connectDB";
import ProjectModel from "@/models/ProjectsModel";
import type { ServerResponse } from "@/types/action-response.types";
import type { ProjectCaseStudy, ProjectType } from "@/types/project.types";
import { slugify } from "@/lib/slugify";
import type { Types } from "mongoose";
import { cacheLife, cacheTag } from "next/cache";

/**
 * Saved thumbnails that must not appear in public, by Cloudinary id. A new picture in admin has a new id, so it shows.
 * EventFlow has a stock placeholder (its page draws a diagram instead), Immarsify shows a private dashboard
 * (replaced with its public website), and this portfolio shows its old design.
 */
const replacedThumbnails: Record<string, string | null> = {
    "projects/thumbnails/a4h8eqg7jsogxxjrlcwg": null,
    "projects/thumbnails/bkiovtk2kjvfxjugffj2": "/projects/immarsify.webp",
    "projects/thumbnails/iacrnpwcj6mpzqqm6ke4": "/projects/portfolio.webp",
};

type ProjectQueryResult = ProjectCaseStudy & {
    _id: Types.ObjectId;
    title: string;
    description: string;
    demoLink?: string;
    repoLink?: string;
  
    thumbnail: {
      id: string;
      url: string;
    };
  
    images: {
      public_id: string;
      url: string;
      caption: string;
    }[];
  
    techs: Array<{
      _id: Types.ObjectId;
      skill: string;
      logo: {
        public_id: string;
        url: string;
      } | null;
    }>;
  };

function serializeProject(
    project: ProjectQueryResult
): ProjectType {
    const thumbnailId = project.thumbnail.id;

    return {
        _id: project._id.toString(),

        title: project.title,

        slug: project.slug ?? slugify(project.title),
        featured: project.featured,
        order: project.order,
        kind: project.kind,
        year: project.year,
        summary: project.summary,
        role: project.role,
        problem: project.problem,
        decisions: project.decisions,
        result: project.result,

        image:
            thumbnailId in replacedThumbnails
                ? replacedThumbnails[thumbnailId]
                : project.thumbnail.url,

        description: project.description,

        demoLink: project.demoLink ?? null,

        repoLink: project.repoLink ?? null,

        thumbnail: {
            id: project.thumbnail.id,
            url: project.thumbnail.url,
        },

        images: project.images.map((image) => ({
            public_id: image.public_id,
            url: image.url,
            caption: image.caption,
        })),

        techs: project.techs.map((tech) => ({
            _id: tech._id.toString(),

            skill: tech.skill,

            logo: tech.logo
                ? {
                    public_id: tech.logo.public_id,
                    url: tech.logo.url,
                }
                : null,
        })),
    };
}

export async function getProjects(): Promise<
    ServerResponse<ProjectType[]>
> {
    "use cache";

    // Projects include skill names and logos.
    cacheTag("projects", "skills");

    try {
        await connectDB();

        const projects = await ProjectModel.find()
            .sort({ createdAt: -1 })
            .populate("techs", "_id skill logo")
            .lean<ProjectQueryResult[]>();

        cacheLife("max");

        return {
            success: true,
            data: projects
                .map(serializeProject)
                .sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
            error: null,
        };
    } catch (error) {
        console.error("[getProjects]", error);
        cacheLife("minutes");

        return {
            success: true,
            data: snapshot.projects,
            error: null,
            isFallback: true,
        };
    }
}