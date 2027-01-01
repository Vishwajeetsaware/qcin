import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { remotePatterns: [{ protocol: "https", hostname: "pzwzbvfkltozkpuxbyab.supabase.co" }] },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion"],
    serverActions: { bodySizeLimit: "4mb" }, // Business Helper payment screenshots (max 3 MB)
  },
};

export default nextConfig;
