import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  cacheComponents: true,
  redirects: async () => [
    { source: "/educations-certifications", destination: "/resume#education", permanent: true },
  ],
  // A preview shows unfinished work, so search engines must not list it.
  headers: async () =>
    process.env.VERCEL_ENV === "preview" ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }] : [],
  // Each filter is a ready-made page, so filtering works without JavaScript.
  rewrites: async () => ({
    beforeFiles: [
      {
        source: "/projects",
        has: [{ type: "query", key: "tech", value: "(?<tech>[^/]+)" }],
        destination: "/projects/tech/:tech",
      },
    ],
    // Every public page as text. The files that exist, such as robots.txt and llms.txt, come first.
    afterFiles: [
      { source: "/:page*.md", destination: "/text/md/:page*" },
      { source: "/:page*.txt", destination: "/text/txt/:page*" },
    ],
    fallback: [],
  }),
};

export default nextConfig;
