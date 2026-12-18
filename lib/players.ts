import data from "@/data/players.json"

/** Written by hand. Everything else about a player comes from data/players.json. */
const PROFILES: Record<string, { group: "pro" | "stream"; about: string; zoom?: number }> = {
  Canyon: { group: "pro", about: "Worlds winner who reached the 2026 final with Gen.G, then signed with Hanwha Life." },
  Sharvel: { group: "pro", about: "Started 2026 on Dplus Kia's academy team and finished it signed to Gen.G." },
  Inspired: { group: "pro", about: "Polish jungler who left Rogue in Europe for Evil Geniuses in 2022, then played for FlyQuest before LYON." },
  NattyNatt: { group: "stream", about: "Solo queue streamer who also played for French Flair until April 2026." },
  Agurin: { group: "stream", about: "Streams solo queue and jungles for CGN Esports in the Prime League." },
  Clid: {
    group: "stream",
    about: "Former T1, Gen.G and Hanwha Life jungler. Caleb's favorite to watch right now, for both fun and learning.",
    // The channel picture is a circle on white, so crop into it.
    zoom: 1.42,
  },
}

const SITES: Record<string, string> = { "www.sooplive.com": "SOOP", "www.twitch.tv": "Twitch", "www.youtube.com": "YouTube" }

export const playersYear = data.year
export const players = data.players.flatMap((p) =>
  PROFILES[p.name] ? [{ ...p, ...PROFILES[p.name], site: SITES[new URL(p.channel).hostname] }] : [],
)
export type Player = (typeof players)[number]
