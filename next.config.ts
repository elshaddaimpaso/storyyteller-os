import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export", // Required for Capacitor
  images: { unoptimized: true }, // Required for static export
  allowedDevOrigins: ["192.168.185.245", "192.168.1.154"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
};

export default nextConfig;