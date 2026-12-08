import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname, "../../"),
  },
  // allowedDevOrigins: ["172.25.160.1"],
  allowedDevOrigins: ['192.168.0.204'],
};


export default nextConfig;