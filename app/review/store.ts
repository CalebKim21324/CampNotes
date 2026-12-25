import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

import type { Review } from "@/components/review/types"

/*
 * Reviews are files on Caleb's own computer, written by `pnpm coach:review`. They only exist in `pnpm dev`: Riot
 * doesn't allow a public product on a personal API key. Every function here checks NODE_ENV itself, and Next fills
 * that in while building, so the built site has no code left that could read them.
 */

/** Where reviews live. The comment keeps the build from bundling the folder along with the code that reads it. */
const folder = () => path.join(/* turbopackIgnore: true */ process.cwd(), ".coach", "reviews")

/** Riot's match ids. Anything else never reaches the disk. */
const ID = /^NA1_\d+$/

/** One review, or null if there is none by that id. */
export async function getReview(id: string): Promise<Review | null> {
  if (process.env.NODE_ENV !== "development") return null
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
  if (process.env.NODE_ENV !== "development") return []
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
