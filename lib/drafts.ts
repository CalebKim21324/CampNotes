/**
 * Drafts are generic write-ups waiting for Caleb's own take: a fundamental marked `draft: true`, or a guide listed
 * in `drafts` in lib/guides.ts. They show in `pnpm dev`, in Vercel preview builds and in local builds run with
 * SHOW_DRAFTS=1, never on the live site, so nothing goes out under Caleb's name before he has read it.
 */
export const SHOW_DRAFTS =
  process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview" || process.env.SHOW_DRAFTS === "1"

export const published = <T extends { draft?: boolean }>(list: T[]) => list.filter((x) => SHOW_DRAFTS || !x.draft)

/**
 * Whether this is Caleb's own computer: `pnpm dev`, or a local build run with SHOW_DRAFTS=1. Reviewed games, and the
 * lookup that opens them, only work here, because Riot doesn't allow a public product on a personal API key. Never on
 * Vercel, previews included.
 */
export const ON_THIS_COMPUTER = process.env.NODE_ENV === "development" || (process.env.SHOW_DRAFTS === "1" && !process.env.VERCEL)

/**
 * Whether pages offer the player lookup's search field. The lookup itself stays closed until app/players/[region]/[id] opens too.
 */
export const LOOKUP_IS_OPEN = ON_THIS_COMPUTER

/**
 * Whether Ask Camp Notes is open: on Caleb's computer, where it can run on their own Claude plan, and anywhere that has a
 * Claude API key for it, since the plan mustn't answer visitors. Pages are built with this, so a new key needs a new build.
 */
export const ASK_IS_OPEN = ON_THIS_COMPUTER || !!process.env.ASK_ANTHROPIC_KEY
