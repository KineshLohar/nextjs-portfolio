import Link from "next/link";

import { ActionDropdownList } from "@/components/action-dropdown-list";
import { OpenModalButton } from "@/components/open-modal-button";
import {
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { getProjects } from "@/lib/data/project";
import { requireAuth } from "@/lib/server-auth";
import type { ProjectType } from "@/types/project.types";

const missingParts = (project: ProjectType) =>
    (["summary", "role", "problem", "decisions", "result"] as const).filter((part) => !project[part]?.length);

export default async function Projects() {
    await requireAuth();

    const response = await getProjects();

    if (!response.success || response.isFallback) {
        return (
            <div className="flex min-h-[400px] items-center justify-center p-4">
                <p className="text-sm text-destructive">
                    The database is unreachable. Please try again.
                </p>
            </div>
        );
    }

    const projectsList = response.data;

    return (
        <div className="w-full h-full flex flex-col gap-4 p-4 sm:p-6">
            <div className="flex w-full items-center justify-between">
                <h1 className="text-2xl font-bold mb-4">
                    Projects
                </h1>

                <OpenModalButton
                    modelType="addProject"
                    label="Add Project"
                />
            </div>

            <div className="min-h-screen w-full">
                {projectsList.length === 0 ? (
                    <div>No Projects found.</div>
                ) : (
                    <Table className="overflow-auto">
                        <TableHeader>
                            <TableRow>
                                {[
                                    "Position",
                                    "Title",
                                    "Kind",
                                    "Year",
                                    "Empty in the case study",
                                    "Demo",
                                    "Repo",
                                    "Techs",
                                    "Actions",
                                ].map((item) => (
                                    <TableCell key={item}>
                                        {item}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {projectsList.map((project) => (
                                <TableRow key={project._id}>
                                    <TableCell className="py-4">
                                        {project.order ?? "Last"}
                                    </TableCell>

                                    <TableCell className="py-4">
                                        <Link href={`/projects/${project.slug}`} className="underline">
                                            {project.title}
                                        </Link>
                                    </TableCell>

                                    <TableCell className="py-4">
                                        {project.kind ?? "Not set"}
                                    </TableCell>

                                    <TableCell className="py-4">
                                        {project.year ?? "Not set"}
                                    </TableCell>

                                    <TableCell className="py-4">
                                        {missingParts(project).join(", ") || "Nothing"}
                                    </TableCell>

                                    <TableCell className="py-4 max-w-36 truncate">
                                        {project.demoLink ?? "N/A"}
                                    </TableCell>

                                    <TableCell className="py-4 max-w-36 truncate">
                                        {project.repoLink ?? "N/A"}
                                    </TableCell>

                                    <TableCell className="py-4 max-w-60 break-words whitespace-normal">
                                        {project.techs
                                            .map(
                                                (tech) =>
                                                    tech.skill
                                            )
                                            .join(", ")}
                                    </TableCell>

                                    <TableCell className="py-4">
                                        <ActionDropdownList
                                            dataKey="projectData"
                                            data={JSON.stringify(
                                                project
                                            )}
                                            editModal="editProject"
                                            deleteModal="deleteProject"
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </div>
        </div>
    );
}