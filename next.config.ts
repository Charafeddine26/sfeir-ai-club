import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // postgres.js and node-ical rely on Node built-ins / BigInt that Turbopack's
  // server bundling mangles ("e.BigInt is not a function"). Keep them external
  // so Next requires them at runtime from node_modules.
  serverExternalPackages: ["postgres", "node-ical"],
};

export default nextConfig;
