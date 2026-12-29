import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import ChampionHero from "@/components/champion-hero"
import ChapterNav from "@/components/chapter-nav"
import GuideEnd from "@/components/guide-end"
import { GuidePart, Rich } from "@/components/guide-parts"
import { PageTransition } from "@/components/motion"
import ProBuild from "@/components/pro-build"
import { championBySlug, championSlug } from "@/lib/champions"
import { getGuide, guideSkin, glance, guides } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"
import { getStats } from "@/lib/pro"
import { roster } from "@/lib/roster"

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => guides.map((g) => ({ slug: championSlug(g.championId) }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = championBySlug((await params).slug)
  const hook = c && getGuide(c.id) && glance(getGuide(c.id)!).hook
  // The guide's hook, plain: "A level 6 champion: farm to your ultimate, then win the fights. …"
  return pageMeta(`${c?.name} jungle guide`, hook ? hook.replaceAll("**", "") : `How I play ${c?.name} jungle, from a peak Master jungler.`)
}

export default async function GuidePage({ params }: Props) {
  const c = championBySlug((await params).slug)
  const guide = c && getGuide(c.id)
  if (!c || !guide) notFound()
  const stats = getStats("all", c.id)

  return (
    <PageTransition id={c.id}>
      <article>
        <ChampionHero id={c.id} skin={guideSkin(c.id)} name={c.name}>
          <p className="mt-3 text-lg text-gray-700">
            Guide by{" "}
            <Link href="/about" className="underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white">
              {guide.author.name}
            </Link>
            , {guide.author.rank}
          </p>
          {roster.some((r) => r.id === c.id) && (
            <Link
              href={`/champions/${championSlug(c.id)}`}
              className="press mt-6 inline-flex h-12 items-center self-start rounded-lg border bg-paper/70 px-7 text-sm font-medium text-gray-900 backdrop-blur transition-colors hover:bg-gray-100"
            >
              See stats
            </Link>
          )}
        </ChampionHero>

        {guide.draft && (
          <p className="mt-10 max-w-2xl rounded-xl border-2 border-dashed border-gray-300 p-5 text-sm leading-relaxed text-gray-600">
            <span className="font-medium text-gray-900">Draft.</span> A generic write-up, waiting on the author&apos;s own
            take. It shows in previews only, never on the live site.
          </p>
        )}

        <div className="mt-10 md:mt-14 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-16">
          <ChapterNav chapters={guide.chapters.map(({ id, title }) => ({ id, title }))} />
          <div className="max-w-2xl divide-y max-md:mt-9">
            {guide.chapters.map((ch) => (
              <section key={ch.id} id={ch.id} className="scroll-mt-14 py-9 first:pt-0 md:scroll-mt-0">
                <h2 className="text-xl sm:text-2xl">{ch.title}</h2>
                {ch.summary ? (
                  <>
                    <p className="mt-3 text-base leading-snug text-gray-900 sm:text-lg">
                      <Rich text={ch.summary} />
                    </p>
                    {ch.parts && (
                      <div className="mt-6 space-y-8">
                        {ch.parts.map((part, i) => (
                          <GuidePart key={i} part={part} championId={c.id} />
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-2 text-gray-500">{ch.about} Not written yet.</p>
                )}
                {ch.id === "builds" && stats && (
                  <div className="mt-6">
                    <h3 className="text-base">What pros build</h3>
                    <ProBuild stats={stats} className="mt-4" />
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
        <GuideEnd guide={guide} />
      </article>
    </PageTransition>
  )
}
