import data from "@/data/players.json"

/** Something a player has won: at an event, or the top of a server's solo queue ladder. */
export type Honour = {
  title: string
  note: string
  /** How often, when it's more than once */
  times?: number
} & (
  | {
      /** The event's short name, for its plaque. Never its logo: Riot doesn't allow those without a license. */
      event: string
    }
  | { server: Server }
)
export type Server = "KR" | "NA" | "EUW"

interface Profile {
  group: "pro" | "stream"
  about: string
  /** The champion they stand in front of, and the skin by its number in Data Dragon: the default one unless Caleb picked another */
  art: { id: string; skin?: number }
  /** The champions they play most, when it's not what Leaguepedia lists */
  champions?: string[]
  honours: Honour[]
  picture: Picture
}
/** A player's picture on the stage. Cut out, they stand on it, `tall` in % of its height; otherwise it's a framed channel picture. */
export interface Picture {
  src: string
  width: number
  height: number
  cutout: boolean
  tall?: number
}

const cutout = (name: string, width: number, height: number, tall: number): Picture => ({ src: `/players/cutouts/${name}.webp`, width, height, tall, cutout: true })

/**
 * Written by hand, in the order the site shows them. The rest about a player comes from data/players.json.
 * Titles and awards are Leaguepedia's (checked December 29, 2026). NattyNatt's rank 1s are from Spilled (Korea), Dose of
 * League (NA) and the ladder screenshot in their own video of June 28, 2025 (EUW). Agurin's in Korea is from Dexerto (July 31, 2023).
 */
const PROFILES: Record<string, Profile> = {
  Canyon: {
    group: "pro",
    about: "Reached the Worlds 2026 final with Gen.G, then signed with Hanwha Life. Has been rank 1 in Korea more than once.",
    art: { id: "Nidalee", skin: 27 }, // DWG, from the Worlds win
    honours: [
      { event: "Worlds", title: "Champion", note: "2020, and Finals MVP" },
      { event: "MSI", title: "Champion", note: "2024 and 2025", times: 2 },
      { event: "EWC", title: "Champion", note: "Esports World Cup 2025" },
      { event: "LCK", title: "Champion", note: "2020 to 2026", times: 6 },
    ],
    picture: cutout("canyon", 637, 545, 68),
  },
  Sharvel: {
    group: "pro",
    about: "Went from Dplus Kia's academy team to Gen.G within a year. \u201cI'm confident I can play Qiyana better than anyone in the world.\u201d",
    art: { id: "Qiyana", skin: 2 }, // True Damage
    honours: [
      { event: "KeSPA", title: "Champion", note: "KeSPA Cup 2026" },
      { event: "Asia", title: "Champion", note: "Asia Masters 2026" },
      { event: "Gen.G", title: "Signed", note: "November 2026" },
    ],
    picture: cutout("sharvel", 606, 553, 68),
  },
  Inspired: {
    group: "pro",
    about: "Polish jungler who came over from Europe in 2022. The only player to be MVP of both the LEC and the LCS.",
    art: { id: "Khazix" },
    honours: [
      { event: "LCS", title: "Champion", note: "2022, 2024 and 2026", times: 3 },
      { event: "LTA", title: "Champion", note: "2025" },
      { event: "LEC", title: "MVP", note: "Summer 2021" },
      { event: "LCS", title: "MVP", note: "Summer 2022" },
    ],
    picture: cutout("inspired", 708, 589, 70),
  },
  Clid: {
    group: "stream",
    about: "Former T1, Gen.G and Hanwha Life jungler. My favorite to watch right now, for both fun and learning.",
    art: { id: "LeeSin", skin: 11 }, // God Fist
    champions: ["LeeSin", "JarvanIV", "Viego"],
    honours: [
      { event: "LCK", title: "Champion", note: "Spring and Summer 2019", times: 2 },
      { event: "LCK", title: "Finals MVP", note: "Summer 2019" },
      { event: "Worlds", title: "Semifinalist", note: "2019, with T1" },
      { event: "LCK", title: "All-Pro First Team", note: "2020" },
    ],
    picture: cutout("clid", 689, 582, 62),
  },
  NattyNatt: {
    group: "stream",
    about: "Took Rengar to the top of Korea, where the champion's ban rate in Challenger went from 11% to 42%.",
    art: { id: "Rengar" },
    champions: ["Rengar", "DrMundo", "Sylas"],
    honours: [
      { server: "NA", title: "Rank 1 North America", note: "December 2026" },
      { server: "KR", title: "Rank 1 Korea", note: "November 2025" },
      { server: "EUW", title: "Rank 1 EU West", note: "June 2025" },
    ],
    picture: { src: "/players/nattynatt-600.webp", width: 600, height: 600, cutout: false },
  },
  Agurin: {
    group: "stream",
    about: "Streams solo queue and jungles for CGN Esports in the Prime League.",
    art: { id: "Khazix" },
    honours: [
      { server: "KR", title: "Rank 1 Korea", note: "July 2023" },
      { server: "EUW", title: "Rank 1 EU West", note: "More than once" },
      { event: "Prime", title: "Champion", note: "Prime League 2025" },
    ],
    picture: cutout("agurin", 378, 582, 78),
  },
}

const SITES: Record<string, string> = { "www.sooplive.com": "SOOP", "www.twitch.tv": "Twitch", "www.youtube.com": "YouTube" }

export const players = Object.entries(PROFILES).flatMap(([name, profile]) => {
  const p = data.players.find((d) => d.name === name)
  return p ? [{ ...p, ...profile, champions: profile.champions ?? p.favorites, site: SITES[new URL(p.channel).hostname] }] : []
})
export type Player = (typeof players)[number]
