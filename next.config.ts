import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["puppeteer", "@prisma/adapter-pg", "pg", "bcryptjs"],
};

export default nextConfig;
