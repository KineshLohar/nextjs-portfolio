'use client'
import { ModalType, useModal } from "@/hooks/use-modal-store"
import { Button } from "./ui/button"

export const OpenModalButton = ({ modelType, label }: { modelType: ModalType, label: string }) => {

    const { onOpen } = useModal()

    const onClick = () => {
        onOpen(modelType)
    }

    return (
        <Button
            className="min-h-11"
            // variant='ghost'
            onClick={onClick}
        >
            {label}
        </Button>
    )
}