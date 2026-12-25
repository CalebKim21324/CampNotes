import { cn } from "@/lib/utils"

/**
 * How a game ended, in the blue and red every League player already knows from op.gg and deeplol. Green isn't used for a
 * win on purpose: here it means "better than a typical Challenger", and a won game can still score low.
 */
export const RESULTS = {
  win: {
    label: "Win",
    tag: "bg-[#2B55B8] dark:bg-[#93B4FF]",
    edge: "bg-[#3F74DF] dark:bg-[#5B8CFF]",
    row: "bg-[#3F74DF]/[0.09] group-hover:bg-[#3F74DF]/[0.17] dark:bg-[#5B8CFF]/[0.13] dark:group-hover:bg-[#5B8CFF]/[0.21]",
  },
  loss: { label: "Loss", tag: "bg-dangerink", edge: "bg-danger", row: "bg-danger/[0.09] group-hover:bg-danger/[0.17] dark:bg-danger/[0.17] dark:group-hover:bg-danger/[0.25]" },
}
export const resultOf = (win: boolean) => RESULTS[win ? "win" : "loss"]

/** A solid label, blue for a win and red for a loss. */
export default function ResultTag({ win, className }: { win: boolean; className?: string }) {
  const { label, tag } = resultOf(win)
  return (
    <span className={cn("inline-flex h-6 min-w-11 items-center justify-center rounded-md px-2 text-[13px] font-semibold leading-none text-paper", tag, className)}>
      {label}
    </span>
  )
}
