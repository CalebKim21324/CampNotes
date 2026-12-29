"use client"

import { useState } from "react"

import BrushTitle from "@/components/title/brush"
import ClawTitle from "@/components/title/claw"
import EyeTitle from "@/components/title/eye"
import FieldTitle from "@/components/title/field"
import PathTitle from "@/components/title/path"
import SmiteTitle from "@/components/title/smite"
import VineTitle from "@/components/title/vine"

const IDEAS = [
  { name: "The eye", about: "Something in the brush opens an eye, and the name comes out around it. It watches your cursor.", Title: EyeTitle },
  { name: "Smite", about: "Smite strikes and leaves its bolt in the N. The letters jump, closest first.", Title: SmiteTitle },
  { name: "Tall grass", about: "The letters stand up out of the brush. It rustles when your cursor walks through.", Title: BrushTitle },
  { name: "Claw marks", about: "The letters land, then three claws rip through.", Title: ClawTitle },
  { name: "Full clear", about: "One line writes the name, like the route on the map, and stops at the crab.", Title: PathTitle },
  { name: "Field notes", about: "Written with a marker, then highlighted like the guides.", Title: FieldTitle },
  { name: "Overgrown", about: "Carved letters that the jungle grows back over.", Title: VineTitle },
]

function Idea({ n, name, about, Title }: (typeof IDEAS)[number] & { n: number }) {
  const [run, setRun] = useState(0)
  return (
    <li id={`idea-${n}`} className="scroll-mt-28 overflow-hidden rounded-xl border bg-paper">
      <button type="button" onClick={() => setRun((r) => r + 1)} aria-label={`Play ${name} again`} className="flex h-80 w-full items-center justify-center px-10 sm:h-96">
        <Title key={run} className="max-h-[78%] w-[min(100%,21rem)]" />
      </button>
      <div className="border-t px-5 py-4">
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
