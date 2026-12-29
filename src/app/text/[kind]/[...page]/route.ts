import { addressOf, markdownOf, pagesOf } from "@/content/site";
import { getProjects } from "@/lib/data/project";
import { getSite } from "@/lib/data/site";

/** Machines ask for /resume.md. People get /resume.txt, because some browsers would download the other one. See next.config.ts. */
const types: Record<string, string> = { md: "text/markdown", txt: "text/plain" };

export async function generateStaticParams() {
  const pages = pagesOf({ projects: (await getProjects()).data ?? [] });
  return Object.keys(types).flatMap((kind) => pages.map((page) => ({ kind, page: page.split("/") })));
}

export async function GET(_: Request, { params }: { params: Promise<{ kind: string; page: string[] }> }) {
  const { kind, page } = await params,
    name = page.join("/"),
    text = types[kind] && markdownOf(name, await getSite());
  if (!text) return new Response("There is no page at this address.\n", { status: 404 });
  return new Response(text, {
    headers: { "Content-Type": `${types[kind]}; charset=utf-8`, Link: `<${addressOf(name)}>; rel="canonical"` },
  });
}
