import type { MetadataRoute } from "next";

import { domain } from "@/constants/constants";

/** AI models may read everything that people can. */
const welcome = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    // A named bot only follows the group with its own name, so each group repeats what is private.
    rules: ["*", ...welcome].map((userAgent) => ({ userAgent, allow: "/", disallow: ["/admin", "/login"] })),
    sitemap: `${domain}/sitemap.xml`,
  };
}
