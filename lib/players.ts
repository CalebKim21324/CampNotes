import data from "@/data/players.json"

/** Something a player has won. `art` is a picture in public/honours, or "rank1" for the top of a solo queue ladder. */
export interface Honour {
  art: string
  title: string
  note: string
  /** How often, when it's more than once */
  times?: number
}

interface Profile {
  group: "pro" | "stream"
  about: string
  /** The champion they stand in front of, and the skin by its number in Data Dragon: the default one unless Caleb picked another */
  art: { id: string; skin?: number }
  /** The champions they play most, when it's not what Leaguepedia lists */
  champions?: string[]
  honours: Honour[]
  zoom?: number
}

/**
 * Written by hand, in the order the site shows them. Everything else about a player comes from data/players.json.
 * Titles and awards are Leaguepedia's (checked December 29, 2026). NattyNatt's rank 1s are from Spilled (Korea), Dose of
 * League (NA) and the ladder screenshot in their own video of June 28, 2025 (EUW).
 */
const PROFILES: Record<string, Profile> = {
  Canyon: {
    group: "pro",
    about: "Reached the Worlds 2026 final with Gen.G, then signed with Hanwha Life. Has been rank 1 in Korea more than once.",
    art: { id: "Nidalee", skin: 27 }, // DWG, from the Worlds win
    honours: [
      { art: "worlds", title: "World champion", note: "2020, Finals MVP" },
      { art: "msi", title: "MSI champion", note: "2024 and 2025", times: 2 },
      { art: "lck", title: "LCK champion", note: "2020 to 2026", times: 6 },
    ],
  },
  Sharvel: {
    group: "pro",
    about: "Went from Dplus Kia's academy team to Gen.G within a year. \u201cI'm confident I can play Qiyana better than anyone in the world.\u201d",
    art: { id: "Qiyana", skin: 2 }, // True Damage
    honours: [
      { art: "cup-blue", title: "KeSPA Cup", note: "Winner, 2026" },
      { art: "cup-violet", title: "Asia Masters", note: "Winner, 2026" },
      { art: "geng", title: "Joined Gen.G", note: "November 2026" },
    ],
  },
  Inspired: {
    group: "pro",
    about: "Polish jungler who came over from Europe in 2022. The only player to be MVP of both the LEC and the LCS.",
    art: { id: "Khazix" },
    honours: [
      { art: "lcs", title: "LCS champion", note: "2022, 2024, 2026", times: 3 },
      { art: "mvp", title: "League MVP", note: "LEC, LCS and LTA", times: 3 },
      { art: "cup-blue", title: "LTA champion", note: "2025" },
    ],
  },
  Clid: {
    group: "stream",
    about: "Former T1, Gen.G and Hanwha Life jungler. My favorite to watch right now, for both fun and learning.",
    art: { id: "LeeSin", skin: 11 }, // God Fist
    champions: ["LeeSin", "JarvanIV", "Viego"],
    honours: [
      { art: "lck", title: "LCK champion", note: "Both 2019 splits", times: 2 },
      { art: "mvp", title: "Finals MVP", note: "Summer 2019" },
      { art: "medal", title: "All-Pro", note: "1st team, 2020" },
    ],
    // The channel picture is a circle on white, so crop into it.
    zoom: 1.42,
  },
  NattyNatt: {
    group: "stream",
    about: "Took Rengar to the top of Korea, where the champion's ban rate in Challenger went from 11% to 42%.",
    art: { id: "Rengar" },
    champions: ["Rengar", "DrMundo", "Sylas"],
    honours: [
      { art: "rank1", title: "Rank 1 NA", note: "December 2026" },
      { art: "rank1", title: "Rank 1 Korea", note: "November 2025" },
      { art: "rank1", title: "Rank 1 EUW", note: "June 2025" },
    ],
  },
  Agurin: {
    group: "stream",
    about: "Streams solo queue and jungles for CGN Esports in the Prime League.",
    art: { id: "Khazix" },
    honours: [
      { art: "rank1", title: "Rank 1 Korea", note: "2023" },
      { art: "rank1", title: "Rank 1 EU", note: "More than once" },
      { art: "cup-green", title: "Prime League", note: "Winner, 2025" },
    ],
  },
}

const SITES: Record<string, string> = { "www.sooplive.com": "SOOP", "www.twitch.tv": "Twitch", "www.youtube.com": "YouTube" }

export const players = Object.entries(PROFILES).flatMap(([name, profile]) => {
  const p = data.players.find((d) => d.name === name)
  return p ? [{ ...p, ...profile, champions: profile.champions ?? p.favorites, site: SITES[new URL(p.channel).hostname] }] : []
})
export type Player = (typeof players)[number]
