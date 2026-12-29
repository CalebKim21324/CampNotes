import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

import type { Review } from "@/components/review/types"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import type { Player } from "@/lib/lookup/types"

/*
 * Reviews are files on Caleb's own computer, written by `pnpm coach:review`. Every function here checks for itself that
 * it's running there (see ON_THIS_COMPUTER). Git ignores the folder, so the live site has nothing to read either.
 */

/** Where reviews live. The comment keeps the build from bundling the folder along with the code that reads it. */
const home = () => process.env.COACH_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".coach")
const folder = () => path.join(/* turbopackIgnore: true */ home(), "reviews")

/** Riot's match ids. Anything else never reaches the disk. */
const ID = /^NA1_\d+$/

/** One review, or null if there is none by that id. */
export async function getReview(id: string): Promise<Review | null> {
  if (!ON_THIS_COMPUTER) return null
  if (!ID.test(id)) return null
  try {
    return JSON.parse(await readFile(path.join(/* turbopackIgnore: true */ folder(), `${id}.json`), "utf8")) as Review
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null
    throw error
  }
}

/** Every review on disk, newest game first. */
export async function getReviews(): Promise<Review[]> {
  if (!ON_THIS_COMPUTER) return []
  // No folder yet just means no reviews yet.
  const files = await readdir(/* turbopackIgnore: true */ folder()).catch(() => [])
  const reviews = await Promise.all(
    files
      .filter((f) => f.endsWith(".json"))
      .map((f) =>
        // One broken file shouldn't take the list down with it.
        getReview(f.slice(0, -5)).catch((error) => {
          console.warn(`Review ${f} left out: ${error instanceof Error ? error.message : error}`)
          return null
        }),
      ),
  )
  return reviews.filter((r) => r !== null).sort((a, b) => b.start - a.start)
}

/** What the last games have in common, counted by scripts/coach/habits.mjs after every review. Null before the first one. */
export async function getHabits(): Promise<Player["habits"] | null> {
  if (!ON_THIS_COMPUTER) return null
  try {
    const { games, habits } = JSON.parse(await readFile(path.join(/* turbopackIgnore: true */ home(), "profile.json"), "utf8"))
    return { games, better: habits.better, good: habits.good, compared: habits.compared }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null
    throw error
  }
}
