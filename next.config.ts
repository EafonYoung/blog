import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["puppeteer", "@prisma/adapter-pg", "pg"],
};

export default nextConfig;
