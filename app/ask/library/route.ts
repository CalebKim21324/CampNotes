import { getLibrary } from "@/lib/voice/library"

// Made once, with the site: the data bot's pushes rebuild it, so its builds are as fresh as the champion pages.
export const dynamic = "force-static"

/** Builds, guides and fundamentals for Ask Camp Notes, fetched when a question first needs them. */
export const GET = async () => Response.json(await getLibrary())
