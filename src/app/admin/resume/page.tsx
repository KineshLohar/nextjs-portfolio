import { OpenModalButton } from "@/components/open-modal-button";
import PDFViewer from "@/components/PDFViewer";
import { getResume } from "@/lib/data/resume";
import { requireAuth } from "@/lib/server-auth";

export default async function Resume() {
    await requireAuth();

    const response = await getResume();

    if (!response.success || response.isFallback) {
        return (
            <div className="flex min-h-[400px] items-center justify-center p-4">
                <p className="text-sm text-destructive">
                    The database is unreachable. Please try again.
                </p>
            </div>
        );
    }

    const resume = response.data;

    return (
        <div className="w-full h-full flex flex-col gap-4 p-4 sm:p-6">
            <div className="flex w-full items-center justify-end">
                <OpenModalButton
                    modelType="changeResume"
                    label="Change Resume"
                />
            </div>

            <div className="min-h-screen w-full">
                {!resume ? (
                    <div className="w-full items-center text-center p-2">
                        Resume Not found!
                    </div>
                ) : (
                    <div className="m-auto max-w-3xl flex items-center flex-col">
                        <h3 className="font-semibold break-all text-muted-foreground text-center w-full my-4">
                            {resume.link}
                        </h3>

                        <PDFViewer url={resume.link} />
                    </div>
                )}
            </div>
        </div>
    );
}