import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import LoadingPlayer from "@/components/lookup/loading"
import Nothing from "@/components/lookup/nothing"
import Profile from "@/components/lookup/profile"
import { PageTransition } from "@/components/motion"
import Updated from "@/components/updated"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { isRegion, riotIdFromPath, riotIdText, type Region, type RiotId } from "@/lib/lookup/id"
import { calebPath, getCaleb, isCaleb } from "@/lib/lookup/caleb"
import { lookUp } from "@/lib/lookup/lookup"
import { pageMeta } from "@/lib/meta"
import { OPGG_URL } from "@/lib/owner"

type Props = PageProps<"/players/[region]/[id]">

/** Nobody can be looked up anywhere else yet, and nothing links here, so there these addresses don't exist. */
async function asked(params: Props["params"]) {
  if (!ON_THIS_COMPUTER) return null
  const { region, id } = await params
  const riotId = riotIdFromPath(id)
  return isRegion(region) && riotId ? { region, id: riotId } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const who = await asked(params)
  if (!who) return { title: "Player lookup" }
  const name = riotIdText(who.id)
  return pageMeta(name, `How ${name} jungles: recent games, champions and habits.`, { siteCard: true })
}

const link = "font-medium text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900"

/** Says whose page it is, since it's the only one that works until Riot approves the site. */
function ThisIsMe({ games }: { games: number }) {
  return (
    <p className="rounded-xl border-2 border-dashed border-gray-300 px-5 py-4 text-sm leading-relaxed text-gray-600">
      <span className="font-medium text-gray-900">This is me, Caleb.</span> I made Camp Notes, and these are my last {games} ranked jungle
      games, as an example of what a lookup gives you.{" "}
      <a href={OPGG_URL} target="_blank" rel="noopener noreferrer" className={link}>
        My op.gg
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </p>
  )
}

async function Result({ region, id }: { region: Region; id: RiotId }) {
  const found = await lookUp(region, id)
  if ("player" in found) {
    const { games, updated } = found.player
    return <Profile player={found.player} note={isCaleb(region, id) ? <ThisIsMe games={games.length} /> : <Updated at={updated} />} />
  }
  return <Nothing id={id} problem={found.problem} example={(await getCaleb()) ? calebPath : undefined} />
}

export default async function PlayerPage({ params }: Props) {
  const who = await asked(params)
  // Before anything is sent, so a bad address answers 404. A loading.tsx would have sent a 200 with its placeholder by now.
  if (!who) notFound()
  return (
    <PageTransition id={riotIdText(who.id)}>
      {/* Keeps the hero's pull up to the top of the screen inside, so what's around it doesn't move when it arrives. */}
      <div className="flow-root">
        <Suspense fallback={<LoadingPlayer />}>
          <Result {...who} />
        </Suspense>
      </div>
    </PageTransition>
  )
}
