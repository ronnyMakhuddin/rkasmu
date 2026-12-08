/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/setup": ["./data/**/*", "./lib/schema.sql"],
    "/pengaturan": ["./data/**/*", "./lib/schema.sql"],
  },
  serverExternalPackages: ["pg"],
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};
export default nextConfig;
