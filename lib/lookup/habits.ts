import type { Player } from "@/lib/lookup/types"

/** The line above the habits: how many games were counted, and what came out of them, also when that's nothing. */
export function habitsIntro({ games, better, good }: Player["habits"]) {
  const over = games === 1 ? "the last ranked jungle game" : `the last ${games} ranked jungle games`
  const found = [better.length && "what to change", good.length && "what already works"].filter(Boolean)
  return found.length
    ? `What keeps coming back over ${over}: ${found.join(", and ")}.`
    : `Nothing in ${over} stands out clearly from how Challenger junglers play, so there's no habit to name yet.`
}
