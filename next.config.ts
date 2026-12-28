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
  // Each filter is a ready-made page, so filtering works without JavaScript.
  rewrites: async () => ({
    beforeFiles: [
      {
        source: "/projects",
        has: [{ type: "query", key: "tech", value: "(?<tech>[^/]+)" }],
        destination: "/projects/tech/:tech",
      },
    ],
    afterFiles: [],
    fallback: [],
  }),
};

export default nextConfig;
