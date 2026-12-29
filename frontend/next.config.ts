import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Names this deployment, so the service worker knows when there is a new one.
    NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now()),
  },
  async redirects() {
    return [
      {
        source: "/n/:slug",
        destination: "/:slug",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
