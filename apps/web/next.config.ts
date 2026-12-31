import type { NextConfig } from "next";

const config: NextConfig = {
  // A self-contained server for the container image.
  output: "standalone",
  // Pages keep the Perl site's addresses, so links from either keep working.
  async rewrites() {
    return [{ source: "/allpics.bml", destination: "/allpics" }];
  },
};

export default config;
