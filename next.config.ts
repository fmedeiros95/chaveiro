import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O app instalado constrói numa pasta só dele, para um build de desenvolvimento não mexer nela.
  distDir: process.env.CHAVEIRO_DIST_DIR || ".next",
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
