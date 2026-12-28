import "server-only";

import snapshot from "@/content/snapshot";
import connectDB from "@/db/connectDB";
import { WorkExperience } from "@/models/WorkExpModel";
import type { ServerResponse } from "@/types/action-response.types";
import type { WorkExperienceType } from "@/types/work-experience.types";
import { cacheLife, cacheTag } from 'next/cache';

type WorkExperienceQuery = {
    _id: {
        toString(): string;
    };
    role: string;
    company: string;
    location: string;
    techs: string;
    descriptions?: {
        _id: {
            toString(): string;
        };
        text: string;
    }[];
    currentlyWorking: boolean;
    startDate: Date;
    endDate?: Date | null;
};
  

export async function getWorkExperiences(): Promise<
    ServerResponse<WorkExperienceType[]>
> {
    "use cache";

    cacheTag("work-experience");

    try {
        const data = await queryWorkExperiences();
        cacheLife("max");

        return { success: true, data, error: null };
    } catch (error) {
        console.error("[getWorkExperiences]", error);
        cacheLife("minutes");

        return {
            success: true,
            data: snapshot.workExperience,
            error: null,
            isFallback: true,
        };
    }
}

async function queryWorkExperiences(): Promise<WorkExperienceType[]> {
    await connectDB();

    const experiences = await WorkExperience.find()
        .sort({ startDate: -1 })
        .lean<WorkExperienceQuery[]>();

    return experiences.map((experience) => ({
        _id: experience._id.toString(),
        role: experience.role,
        company: experience.company,
        location: experience.location,
        techs: experience.techs,
        descriptions:
            experience.descriptions?.map(
                (description) => ({
                    _id: description._id.toString(),
                    text: description.text,
                })
            ) ?? [],
        currentlyWorking:
            experience.currentlyWorking,
        startDate:
            experience.startDate.toISOString(),
        endDate:
            experience.endDate
                ? experience.endDate.toISOString()
                : null,
    }));
}