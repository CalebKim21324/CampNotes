import { existsSync } from "node:fs"

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Data Dragon images are already small and CDN-cached.
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "ddragon.leagueoflegends.com", pathname: "/cdn/**" }],
  },
  async redirects() {
    return [
      { source: "/tierlist", destination: existsSync("data/soloq.json") ? "/tierlist/soloq" : "/tierlist/pro", permanent: false },
      { source: "/champion/:slug", destination: "/champions/:slug", permanent: true },
    ]
  },
}

export default nextConfig
