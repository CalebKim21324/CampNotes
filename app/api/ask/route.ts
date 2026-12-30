import { ASK_IS_OPEN, ON_THIS_COMPUTER } from "@/lib/drafts"
import { apiKey, askApi } from "@/lib/voice/api"
import { AskError } from "@/lib/voice/ask"
import { voiceData } from "@/lib/voice/data"
import { readLessons } from "@/lib/voice/lessons"
import { getLibrary } from "@/lib/voice/library"
import { mayAsk } from "@/lib/voice/limit"
import { voiceClientTools } from "@/lib/voice/tools"
import { MAX_QUESTION, type Exchange, type Library, type Problem, type Source } from "@/lib/voice/types"

/** In seconds. Claude gets 30 for an answer, and the first one after a quiet spell also has to start up. */
export const maxDuration = 60

/** How much of the conversation goes along with a question, so "And his runes?" makes sense. */
const MAX_HISTORY = 3
const MAX_PASSED_ON = 600
const STATUS: Record<Problem, number> = { "not-configured": 503, limit: 429, refused: 422, unavailable: 502 }

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } })

/**
 * Whether it comes from this site's own page. Every question is on the owner's Claude plan or paid by them, so another site
 * mustn't be able to ask one. On their computer it also has to be opened there, and not by someone else on their network.
 */
function fromThisPage({ headers }: Request) {
  const host = headers.get("host") ?? ""
  const origin = headers.get("origin") ?? ""
  const here = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
  return (here || !!process.env.VERCEL) && URL.canParse(origin) && new URL(origin).host === host
}

const isText = (value: unknown): value is string => typeof value === "string" && !!value.trim()

function readHistory(value: unknown): Exchange[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((e) => isText(e?.ask) && isText(e?.answer))
    .slice(-MAX_HISTORY)
    .map(({ ask, answer }) => ({ ask: ask.slice(0, MAX_PASSED_ON), answer: answer.slice(0, MAX_PASSED_ON) }))
}

let library: Promise<Library> | undefined

/** Builds, guides and fundamentals, read once. Again if that fails, or if Data Dragon was down and there are no builds. */
function readLibrary() {
  library ??= getLibrary().then(
    (found) => {
      if (!Object.keys(found.builds).length) library = undefined
      return found
    },
    (error) => {
      library = undefined
      throw error
    },
  )
  return library
}

/** Answers one question: { question, history } in, and { answer, sources } or { error } out. */
export async function POST(request: Request) {
  // Hidden along with the Ask page that uses it
  if (!ASK_IS_OPEN || !voiceData) return json({ error: "not_found" }, 404)
  if (!fromThisPage(request)) return json({ error: "forbidden" }, 403)
  const { question, history } = Object(await request.json().catch(() => null))
  if (!isText(question) || question.length > MAX_QUESTION) return json({ error: "bad_question" }, 400)
  // Vercel sets this itself, so a visitor can't pretend to be someone else.
  if (!ON_THIS_COMPUTER && !mayAsk(request.headers.get("x-forwarded-for") ?? "")) return json({ error: "limit" }, STATUS.limit)

  const sources: Source[] = []
  // Most answers need it, and it can load while Claude reads the question. If it fails, the tools say so.
  readLibrary().catch(() => {})
  try {
    const askClaude = apiKey() ? askApi : (await import("@/lib/voice/claude")).askClaude
    const answer = await askClaude({
      question: question.trim(),
      history: readHistory(history),
      tools: voiceClientTools(voiceData, readLibrary, (found) => sources.push(...found)),
      study: !!readLessons(),
      signal: request.signal,
    })
    return json({ answer, sources })
  } catch (error) {
    const problem = error instanceof AskError ? error.problem : "unavailable"
    // Nobody is waiting any more when they've left the page or started a new chat.
    if (!request.signal.aborted) console.error(`Ask: ${error instanceof Error ? error.message : error}`)
    return json({ error: problem }, STATUS[problem])
  }
}
