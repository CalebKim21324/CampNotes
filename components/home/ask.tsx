import Link from "next/link"

import Gold from "@/components/gold"
import AskDemo, { type AskExample } from "@/components/home/ask-demo"
import { championSlug, getChampion } from "@/lib/champions"
import { getDdragon } from "@/lib/ddragon"
import { mapRules, published } from "@/lib/fundamentals"
import { getSoloqBuild } from "@/lib/soloq-builds"
import { soloq } from "@/lib/soloq"

/** Whose build the example asks for: a jungler everyone knows. */
const BUILD = "LeeSin"

/** Questions with answers made from today's own pages, so what the homepage shows is never out of date. */
async function examples(): Promise<AskExample[]> {
  const out: AskExample[] = []
  const top = soloq?.champions.filter((c) => c.tier === "S").slice(0, 3) ?? []
  if (soloq && top.length === 3) {
    out.push({
      question: "Who should I play right now?",
      answer: `${top[0].name} is the strongest jungler on patch ${soloq.patch}, winning ${top[0].winRate.toFixed(1)}% of games. ${top[1].name} and ${top[2].name} come next.`,
      source: { href: "/tierlist/soloq", label: "Solo queue tier list", champions: top.map((c) => c.id) },
    })
  }

  const core = getSoloqBuild(BUILD)?.core?.options[0]
  const dd = core && (await getDdragon())
  const items = core?.key.split(",").filter(Boolean).map((id) => dd?.items[id]?.name)
  if (soloq && items?.length && items.every(Boolean)) {
    const { name } = getChampion(BUILD)
    out.push({
      question: `What do I build on ${name}?`,
      answer: `The most picked core on patch ${soloq.patch} is ${items.join(", then ")}. ${name}'s page has the runes, boots and skill order too.`,
      source: { href: `/champions/${championSlug(BUILD)}`, label: `${name} stats`, champions: [BUILD] },
    })
  }

  const baron = published(mapRules).find((r) => r.id === "baron")
  if (baron) {
    out.push({
      question: "When should I start Baron?",
      answer:
        "When someone on their team is dead, their jungler most of all. Win a fight or catch someone first, gather three or more at the pit, and start while they're still dead.",
      source: { href: "/fundamentals#baron", label: baron.title, champions: [] },
    })
  }
  return out
}

/** Ask Camp Notes on the homepage: a working field, and what comes back. */
export default async function HomeAsk({ heading }: { heading: string }) {
  const shown = await examples()
  if (!shown.length) return null
  return (
    <section className="band py-12 sm:py-20">
      <div className="wide">
        <AskDemo examples={shown}>
          <h2 className={heading}>
            <Gold>Ask</Gold> between games
          </h2>
          <p className="mt-2.5 max-w-md text-gray-600">
            A short answer from the tier lists, builds and guides on this site, with a link to the page it came from. Your question goes to Claude, an AI,
            which writes the answer.{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-gray-900">
              Privacy
            </Link>
          </p>
        </AskDemo>
      </div>
    </section>
  )
}
