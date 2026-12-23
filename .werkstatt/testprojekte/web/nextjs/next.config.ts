// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
   // braucht babel-plugin-react-compiler
  images: { remotePatterns: [new URL("https://images.example.com/**")] },
};

export default nextConfig;
