import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Semua halaman membaca database langsung, jadi selalu dirender saat dibuka.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  outputFileTracingIncludes: { "/admin/pelayanan/surat/[[]id[]]/pdf": ["./public/logo.png"], "/surat/[[]token[]]": ["./public/logo.png"] },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
