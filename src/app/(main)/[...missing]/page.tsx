import type { Metadata } from "next";

import { MissingPage } from "@/components/site/missing-page";

// Built ahead of time, so that the answer is 404. See projects/[slug].
export const ensureStatic = "navigation";
export const generateStaticParams = () => [{ missing: ["404"] }];

export const metadata: Metadata = { title: "Page not found" };

/** Every unknown address. It lies in the public layout, so the matter stays when the visitor finds the way back. */
export default MissingPage;
