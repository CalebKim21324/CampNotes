import PlayersStage from "@/components/home/players-stage"
import { getChampion, splashUrl } from "@/lib/champions"
import { players } from "@/lib/players"

/** Junglers worth studying, pros first, one at a time with the titles that show why (see lib/players.ts). */
export default function PlayersToWatch({ children }: { children: React.ReactNode }) {
  return (
    <PlayersStage
      players={players.map((p) => ({
        name: p.name,
        group: p.group,
        team: p.team || "Streamer",
        about: p.about,
        honours: p.honours,
        picture: p.picture,
        art: splashUrl(p.art.id, p.art.skin),
        champions: p.champions.slice(0, 4).map((id) => ({ id, name: getChampion(id).name })),
        channel: p.channel,
        site: p.site,
      }))}
    >
      {children}
    </PlayersStage>
  )
}
