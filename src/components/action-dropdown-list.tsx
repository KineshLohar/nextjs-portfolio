'use client'

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ModalType, useModal } from "@/hooks/use-modal-store";
import { Ellipsis, Eye, FilePenLine, Trash } from "lucide-react";

interface ActionDropdownListProps {
    data?: string;
    dataKey: string;
    viewModal?: ModalType;
    editModal?: ModalType;
    deleteModal?: ModalType;
}


export const ActionDropdownList = ({ data, dataKey, viewModal, editModal, deleteModal }: ActionDropdownListProps) => {

    const { onOpen } = useModal()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type="button" variant='ghost' className="size-11">
                    <Ellipsis />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                {
                    viewModal &&
                    <DropdownMenuItem onClick={() => onOpen(viewModal, { [dataKey]: data ? JSON.parse(data) : null })} className="">
                        <Eye /> View
                    </DropdownMenuItem>
                }
                {
                    editModal &&
                    <DropdownMenuItem onClick={() => onOpen(editModal, { [dataKey]: data ? JSON.parse(data) : null })} className="">
                        <FilePenLine /> Edit
                    </DropdownMenuItem>
                }
                {
                    deleteModal &&
                    <DropdownMenuItem onClick={() => onOpen(deleteModal, { [dataKey]: data ? JSON.parse(data) : null })} className="text-destructive ">
                        <Trash className="text-destructive" /> Delete
                    </DropdownMenuItem>
                }
            </DropdownMenuContent>
        </DropdownMenu>
    )
}