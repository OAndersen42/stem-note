import type { NextConfig } from "next";

// On GitHub Pages the site is served from /stem-note, so the deploy workflow
// sets PAGES_BASE_PATH. Locally it is empty and the app runs at /.
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
