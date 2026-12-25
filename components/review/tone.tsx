import { ArrowUp, Check, Minus, TriangleAlert, X } from "lucide-react"

import type { FightStep, Measure, Tone, Topic } from "@/components/review/types"
import { cn } from "@/lib/utils"

interface Look {
  label: string
  fill: string
  ink: string
  text: string
  Icon: typeof Check
}

/** The gold is the marksman badge's (see class-tag.tsx), since red is kept for real mistakes. */
export const TONES: Record<Tone, Look> = {
  good: { label: "Did well", fill: "bg-brush", ink: "text-white", text: "text-brushink", Icon: Check },
  better: { label: "Could be better", fill: "bg-[#E9B02C]", ink: "text-[#2E1F00]", text: "text-gray-900", Icon: ArrowUp },
  lesson: { label: "Lesson", fill: "bg-danger", ink: "text-white", text: "text-dangerink", Icon: TriangleAlert },
  note: { label: "Note", fill: "bg-gray-400", ink: "text-paper", text: "text-gray-600", Icon: Minus },
}

/** Steps of a fight. A neutral one only sets the scene, so its label is just for screen readers. */
export const CALLS: Record<FightStep["call"], Look> = {
  good: { ...TONES.good, label: "Good call" },
  mistake: { ...TONES.lesson, label: "Mistake", Icon: X },
  neutral: TONES.note,
}

/** Next to a typical Challenger. Behind isn't a mistake, so it's gold, not red. `on` is for text on top of the fill. */
export const STANDING: Record<Measure["tone"], { label: string; fill: string; on: string; stroke: string; text: string }> = {
  good: { label: "Ahead", fill: "bg-brush", on: "text-paper", stroke: "stroke-brush", text: "text-brushink" },
  even: { label: "Even", fill: "bg-gray-500", on: "text-paper", stroke: "stroke-gray-500", text: "text-gray-600" },
  behind: { label: "Behind", fill: "bg-[#E9B02C]", on: "text-[#2E1F00]", stroke: "stroke-[#E9B02C]", text: "text-gray-900" },
}

export const TOPICS: Record<Topic, string> = {
  clear: "Clearing",
  path: "Pathing",
  gank: "Ganking",
  objective: "Objectives",
  reset: "Recalling",
  tempo: "Tempo",
  invade: "Invading",
  tracking: "Tracking",
  trade: "Trading",
}

/** A colored square with its own icon, so what it says doesn't rest on color alone. */
function Mark({ look: { fill, ink, Icon }, className }: { look: Look; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md", fill, ink, className)}>
      <Icon className="h-3.5 w-3.5" strokeWidth={3} />
    </span>
  )
}

/** What kind of moment this is. */
export const ToneMark = ({ tone, className }: { tone: Tone; className?: string }) => <Mark look={TONES[tone]} className={className} />

/** Whether a step in a fight was the right call. */
export const CallMark = ({ call, className }: { call: FightStep["call"]; className?: string }) => <Mark look={CALLS[call]} className={className} />
