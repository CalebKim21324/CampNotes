import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import LoadingPlayer from "@/components/lookup/loading"
import Nothing from "@/components/lookup/nothing"
import Profile from "@/components/lookup/profile"
import { PageTransition } from "@/components/motion"
import Updated from "@/components/updated"
import { isRegion, riotIdFromPath, riotIdText, type Region, type RiotId } from "@/lib/lookup/id"
import { lookUp } from "@/lib/lookup/lookup"
import { pageMeta } from "@/lib/meta"

type Props = PageProps<"/players/[region]/[id]">

async function asked(params: Props["params"]) {
  const { region, id } = await params
  const riotId = riotIdFromPath(id)
  return isRegion(region) && riotId ? { region, id: riotId } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const who = await asked(params)
  if (!who) return { title: "Player lookup" }
  const name = riotIdText(who.id)
  return pageMeta(name, `How ${name} jungles: habits, champions and recent games.`, { siteCard: true })
}

async function Result({ region, id }: { region: Region; id: RiotId }) {
  const found = await lookUp(region, id)
  return "player" in found ? (
    <Profile player={found.player} note={<Updated at={found.player.updated} />} />
  ) : (
    <Nothing id={id} problem={found.problem} />
  )
}

export default async function PlayerPage({ params }: Props) {
  const who = await asked(params)
  // Before anything is sent, so a bad address answers 404. A loading.tsx would have sent a 200 with its placeholder by now.
  if (!who) notFound()
  return (
    <PageTransition id={riotIdText(who.id)}>
      <Suspense fallback={<LoadingPlayer />}>
        <Result {...who} />
      </Suspense>
    </PageTransition>
  )
}
