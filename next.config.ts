import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // three ships untranspiled ESM examples.
  transpilePackages: ["three"],
};

export default nextConfig;
