/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: "/portfolio",
  distDir: process.env.PORTFOLIO_DIST_DIR || ".next",
  webpack(config, { dev }) {
    if (dev) {
      const existing = config.watchOptions?.ignored
      const runtimeFiles = String.raw`[\\/](?:\.data|\.capture-work)[\\/]|[\\/]docs[\\/]previews[\\/]`
      config.watchOptions = { ...config.watchOptions, ignored: existing instanceof RegExp ? new RegExp(`(?:${existing.source})|${runtimeFiles}`, existing.flags) : [...(Array.isArray(existing) ? existing : existing ? [existing] : []), "**/.data/**", "**/.capture-work/**", "**/docs/previews/**"] }
    }
    return config
  },
  async headers() { return [{ source: "/owner-alerts-sw.js", headers: [{ key: "Service-Worker-Allowed", value: "/portfolio" }, { key: "Cache-Control", value: "no-cache" }] }] },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "assets.aceternity.com",
      },
    ],
    unoptimized: true,
  },
}

export default nextConfig
