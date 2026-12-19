import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  output: "export",
  basePath: isProd ? "/APEXWIZARD" : undefined,
  assetPrefix: isProd ? "/APEXWIZARD" : undefined,
  images: { unoptimized: true },
};

export default nextConfig;
