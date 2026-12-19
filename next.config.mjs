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
      // The old address goes to the custom domain (SITE in lib/meta.ts). /riot.txt stays served there, since Riot's
      // developer portal may still check it at the address the API key application was filed with.
      {
        source: "/:path((?!riot\\.txt$).*)",
        has: [{ type: "host", value: "campnotes.vercel.app" }],
        destination: "https://www.campnotes.lol/:path",
        permanent: true,
      },
      { source: "/tierlist", destination: existsSync("data/soloq.json") ? "/tierlist/soloq" : "/tierlist/pro", permanent: false },
      { source: "/champion/:slug", destination: "/champions/:slug", permanent: true },
    ]
  },
}

export default nextConfig
