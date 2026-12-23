/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/**/*": ["./lib/schema.sql"], // migrasi otomatis bisa berjalan dari halaman mana pun
    "/setup": ["./data/**/*", "./lib/schema.sql"],
    "/pengaturan": ["./data/**/*", "./lib/schema.sql"],
  },
  serverExternalPackages: ["pg"],
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};
export default nextConfig;
