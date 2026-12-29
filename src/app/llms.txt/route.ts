import { llms } from "@/content/site";
import { getSite } from "@/lib/data/site";

export const GET = async () => new Response(llms(await getSite()), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
