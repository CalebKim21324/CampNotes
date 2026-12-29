/**
 * Drafts are generic write-ups waiting for Caleb's own take: a fundamental marked `draft: true`, or a guide listed
 * in `drafts` in lib/guides.ts. They show in `pnpm dev`, in Vercel preview builds and in local builds run with
 * SHOW_DRAFTS=1, never on the live site, so nothing goes out under Caleb's name before he has read it.
 */
export const SHOW_DRAFTS =
  process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview" || process.env.SHOW_DRAFTS === "1"

/**
 * Whether to show Ask Camp Notes, which is built but not public yet. Everywhere else it answers 404 and nothing links to it.
 * To open it to everyone, make this `true`.
 */
export const SHOW_UNRELEASED = SHOW_DRAFTS

export const published = <T extends { draft?: boolean }>(list: T[]) => list.filter((x) => SHOW_DRAFTS || !x.draft)

/**
 * Whether this is Caleb's own computer: `pnpm dev`, or a local build run with SHOW_DRAFTS=1. His reviewed games, and
 * the lookup that opens them, only work here, because Riot doesn't allow a public product on a personal API key. Never on Vercel, previews included.
 */
export const ON_THIS_COMPUTER = process.env.NODE_ENV === "development" || (process.env.SHOW_DRAFTS === "1" && !process.env.VERCEL)
