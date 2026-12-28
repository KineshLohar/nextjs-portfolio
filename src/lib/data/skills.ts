import "server-only";

import snapshot from "@/content/snapshot";
import connectDB from "@/db/connectDB";
import { requireAuth } from "@/lib/server-auth";
import Skill from "@/models/SkillModel";
import type { ServerResponse } from "@/types/action-response.types";
import type { SkillAggregationItem, SkillData, SkillSectionType } from "@/types/skill.types";
import type { Types } from "mongoose";
import { cacheLife, cacheTag } from "next/cache";


type SkillAggregationResult = {
    type: string;
    skills: Array<
        Omit<SkillAggregationItem, "_id"> & {
            _id: Types.ObjectId;
        }
    >;
};

export async function getAdminSkills(): Promise<
    ServerResponse<SkillData[]>
> {
    await requireAuth();

    try {
        await connectDB();

        const skills = await Skill.find()
            .sort({ skill: 1 })
            .lean();

        const data: SkillData[] = skills.map((skill) => ({
            _id: String(skill._id),
            userId: String(skill.userId),
            skill: skill.skill,
            level: skill.level,
            type: skill.type,
            experience: skill.experience ?? "",
            projects: skill.projects ?? "",
            description: skill.description ?? "",
            logo: skill.logo
                ? {
                    public_id: skill.logo.public_id,
                    url: skill.logo.url,
                }
                : {
                    public_id: "",
                    url: "",
                },
        }));

        return {
            success: true,
            data,
            error: null,
        };
    } catch (error) {
        console.error("[getAdminSkills]", error);

        return {
            success: false,
            data: null,
            error: "Failed to load skills.",
        };
    }
}

export async function getSkills(): Promise<
    ServerResponse<SkillSectionType[]>
> {
    "use cache";

    cacheTag("skills");

    try {
        await connectDB();

        const data = await Skill.aggregate<SkillAggregationResult>([
            {
                $group: {
                    _id: "$type",
                    skills: {
                        $push: {
                            _id: "$_id",
                            skill: "$skill",
                            level: "$level",
                            experience: "$experience",
                            projects: "$projects",
                            logo: "$logo",
                            description: "$description",
                            type: "$type"
                        },
                    },
                },
            },
            {
                $project: {
                    _id: 0,
                    type: "$_id",
                    skills: 1,
                },
            },
        ]);

        const serializedData: SkillSectionType[] = data.map((section) => ({
            type: section.type,

            skills: section.skills.map((skill) => ({
                _id: String(skill._id),
                skill: skill.skill,
                level: skill.level,
                experience: skill.experience ?? null,
                projects: skill.projects ?? null,
                logo: skill.logo
                    ? {
                        public_id: skill.logo.public_id,
                        url: skill.logo.url,
                    }
                    : null,
                description: skill.description ?? null,
            })),
        }));

        cacheLife("max");

        return {
            success: true,
            data: serializedData,
            error: null,
        };
    } catch (error) {
        console.error("[getSkills]", error);
        cacheLife("minutes");

        return {
            success: true,
            data: snapshot.skills,
            error: null,
            isFallback: true,
        };
    }
}

