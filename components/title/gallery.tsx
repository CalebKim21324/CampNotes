"use client"

import { useState } from "react"

import FogTitle from "@/components/title/fog"
import GemTitle from "@/components/title/gem"
import RiseTitle from "@/components/title/rise"
import WardedTitle from "@/components/title/warded"
import WeightTitle from "@/components/title/weight"

const IDEAS = [
  { name: "The t is a ward", about: "The name lies in the fog. A ward lands as the t and lights it up, then its light follows your cursor.", Title: WardedTitle },
  { name: "Ward at the end", about: "The same, with every letter left as it is and the ward standing after the name.", Title: () => <WardedTitle place="end" /> },
  { name: "Ward gem", about: "The o is the green gem of a ward. It catches the light from where your cursor is.", Title: GemTitle },
  { name: "Out of the fog", about: "No drawing. The fog clears letter by letter, and a soft green light follows your cursor.", Title: FogTitle },
  { name: "Rise", about: "No drawing. The letters come up one after the other, and lift under your cursor.", Title: RiseTitle },
  { name: "Swell", about: "No drawing. The letters go from thin to bold and settle, and swell again under your cursor.", Title: WeightTitle },
]

function Idea({ n, name, about, Title }: (typeof IDEAS)[number] & { n: number }) {
  const [run, setRun] = useState(0)
  return (
    <li id={`idea-${n}`} className="flex scroll-mt-28 flex-col overflow-hidden rounded-xl border bg-paper">
      <button
        type="button"
        onClick={() => setRun((r) => r + 1)}
        aria-label={`Play ${name} again`}
        className="flex h-60 w-full items-center px-7 font-display text-[2.5rem] font-semibold leading-[1.05] tracking-tighter text-gray-900 sm:h-72 sm:px-12 sm:text-5xl lg:text-[3.5rem]"
      >
        <Title key={run} />
      </button>
      <div className="flex-1 border-t px-5 py-4">
        <h2 className="text-lg">
          {n}. {name}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-gray-600">{about}</p>
      </div>
    </li>
  )
}

export default function TitleGallery() {
  return (
    <ul className="mt-12 grid gap-6 md:grid-cols-2">
      {IDEAS.map((idea, i) => (
        <Idea key={idea.name} n={i + 1} {...idea} />
      ))}
    </ul>
  )
}
