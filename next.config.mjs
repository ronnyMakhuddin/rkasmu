/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/setup": ["./data/**/*", "./lib/schema.sql"],
    "/pengaturan": ["./data/**/*", "./lib/schema.sql"],
  },
  serverExternalPackages: ["pg"],
};
export default nextConfig;
