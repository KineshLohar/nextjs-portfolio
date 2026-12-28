import "server-only";

import snapshot from "@/content/snapshot";
import connectDB from "@/db/connectDB";
import ProjectModel from "@/models/ProjectsModel";
import type { ServerResponse } from "@/types/action-response.types";
import type { ProjectCaseStudy, ProjectType } from "@/types/project.types";
import { caseStudyDrafts, replacedThumbnails, titleDrafts } from "@/content/case-studies";
import { slugify } from "@/lib/slugify";
import type { Types } from "mongoose";
import { cacheLife, cacheTag } from "next/cache";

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
    const id = project._id.toString();
    const draft = caseStudyDrafts[id] ?? {};
    const title = titleDrafts[project.title] ?? project.title;
    const thumbnailId = project.thumbnail.id;

    return {
        _id: id,

        title,

        slug: project.slug ?? draft.slug ?? slugify(title),
        featured: project.featured ?? draft.featured,
        order: project.order ?? draft.order,
        kind: project.kind ?? draft.kind,
        year: project.year ?? draft.year,
        summary: project.summary ?? draft.summary,
        role: project.role ?? draft.role,
        problem: project.problem ?? draft.problem,
        decisions: project.decisions ?? draft.decisions,
        result: project.result ?? draft.result,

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