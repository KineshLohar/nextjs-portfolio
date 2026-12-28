import { OpenModalButton } from "@/components/open-modal-button";
import SkillsTable from "@/components/skills/skills-table";
import { getAdminSkills } from "@/lib/data/skills";
import { requireAuth } from "@/lib/server-auth";

export default async function Skills() {
    await requireAuth();

    const response = await getAdminSkills();

    if (!response.success || !response.data) {
        return (
            <div className="w-full p-4 text-center">
                Failed to load skills.
            </div>
        );
    }

    const skills = response.data;

    return (
        <div className="w-full h-full flex flex-col gap-4 p-4 sm:p-6">
            <div className="flex w-full items-center justify-end">
                <OpenModalButton modelType='addSkill' label="Add Skill" />
            </div>
            <div className="h-full w-full">
                {
                    skills?.length < 1 ? (
                        <div>
                            Skills Not found!
                        </div>
                    )
                        :
                        <SkillsTable skillsList={skills} />
                }
            </div>
        </div>
    )
}