import { requireAuth } from "@/lib/server-auth";
import { redirect } from "next/navigation";

export default async function Admin() {
    await requireAuth();
    redirect("/admin/work-experience");
}