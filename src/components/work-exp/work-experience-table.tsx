
import { format } from "date-fns"
import { ActionDropdownList } from "../action-dropdown-list"
import type { getWorkExperiences } from "@/lib/data/work-experience";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "../ui/table";

type WorkExperienceList = NonNullable<
    Awaited<ReturnType<typeof getWorkExperiences>>["data"]
>;

interface WorkExpTableProps {
    experienceList: WorkExperienceList;
}

export default function WorkExpTable({ experienceList }: WorkExpTableProps) {

    return (
        <div className="w-full h-full">
            <Table className=" overflow-auto">
                <TableHeader>
                    <TableRow>
                        {['Role', 'Company', 'Start Date', 'Currently Working', 'End Date', 'Actions'].map((item, i) => (
                            <TableCell key={i}>{item}</TableCell>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody className="">
                    {experienceList?.map((exp) => (
                        <TableRow key={exp._id}>
                            <TableCell className="py-4">{exp.role}</TableCell>
                            <TableCell className="py-4">{exp.company}</TableCell>
                            <TableCell className="py-4">{format(new Date(exp.startDate), 'dd MMM yyyy')}</TableCell>
                            <TableCell className="py-4">{exp.currentlyWorking ? <span className="bg-volt text-on-volt px-4 py-1.5 rounded-full">Working</span> : <span>Past</span>}</TableCell>
                            <TableCell className="py-4">
                                {!exp.currentlyWorking && exp.endDate
                                    ? format(new Date(exp.endDate), "dd MMM yyyy")
                                    : "N/A"}
                            </TableCell>
                            <TableCell className="py-4">
                                <ActionDropdownList
                                    dataKey="workExperienceData"
                                    data={JSON.stringify(exp)}
                                    editModal="editWorkExp"
                                    deleteModal="deleteWorkExp"
                                />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}