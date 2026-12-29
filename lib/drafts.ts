/**
 * Drafts are generic write-ups waiting for Caleb's own take: a fundamental marked `draft: true`, or a guide listed
 * in `drafts` in lib/guides.ts. They show in `pnpm dev`, in Vercel preview builds and in local builds run with
 * SHOW_DRAFTS=1, never on the live site, so nothing goes out under Caleb's name before he has read it.
 */
export const SHOW_DRAFTS =
  process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview" || process.env.SHOW_DRAFTS === "1"

/**
 * Whether to show the pages that are built but wait for Riot's production key: Ask Camp Notes and player lookup. Everywhere
 * else they answer 404 and nothing links to them. To open them to everyone, make this `true`.
 */
export const SHOW_UNRELEASED = SHOW_DRAFTS

export const published = <T extends { draft?: boolean }>(list: T[]) => list.filter((x) => SHOW_DRAFTS || !x.draft)

/**
 * Whether this is Caleb's own computer: `pnpm dev`, or a local build run with SHOW_DRAFTS=1. His reviewed games only show
 * here, because Riot doesn't allow a public product on a personal API key. Never on Vercel, previews included.
 */
export const ON_THIS_COMPUTER = process.env.NODE_ENV === "development" || (process.env.SHOW_DRAFTS === "1" && !process.env.VERCEL)
