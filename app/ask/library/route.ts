import { SHOW_UNRELEASED } from "@/lib/drafts"
import { getLibrary } from "@/lib/voice/library"

// Made once, with the site: the data bot's pushes rebuild it, so its builds are as fresh as the champion pages.
export const dynamic = "force-static"

/** Builds, guides and fundamentals for Ask Camp Notes, fetched when a question first needs them. Hidden along with its page. */
export const GET = async () => (SHOW_UNRELEASED ? Response.json(await getLibrary()) : new Response(null, { status: 404 }))
