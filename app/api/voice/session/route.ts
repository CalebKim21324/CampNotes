import { SHOW_UNRELEASED } from "@/lib/drafts"

const API = "https://api.elevenlabs.io/v1/convai/conversation/get-signed-url"

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } })

/**
 * Whether the request comes from a page on this site. Browsers set these headers themselves, so another site can't
 * start sessions from its visitors' browsers. That's all this stops: a script can send any headers, so anyone can still
 * call this route. The agent's daily cap (voice/agent.json) and the account's credits are the only limits on that, so it
 * needs a real rate limit before it's public.
 */
function fromThisSite({ headers }: Request) {
  const site = headers.get("sec-fetch-site")
  const origin = headers.get("origin")
  if (site && site !== "same-origin") return false
  // Browsers too old for Sec-Fetch-Site still name the page's origin on a POST.
  if (origin) return URL.canParse(origin) && new URL(origin).host === headers.get("host")
  return site !== null
}

/**
 * Gets the private agent's signed URL, which starts one conversation and expires if it isn't used. The API key stays
 * here. ElevenLabs puts the agent's ID in the URL, but without a signature the ID alone opens nothing.
 */
export async function POST(request: Request) {
  // Hidden along with the Ask page that uses it
  if (!SHOW_UNRELEASED) return json({ error: "not_found" }, 404)
  if (!fromThisSite(request)) return json({ error: "forbidden" }, 403)

  const key = process.env.ELEVENLABS_API_KEY
  const agent = process.env.ELEVENLABS_ASK_AGENT_ID
  if (!key || !agent) return json({ error: "not_configured" }, 503)

  try {
    // With a conversation ID included, the signature works only once.
    const query = new URLSearchParams({ agent_id: agent, include_conversation_id: "true" })
    const res = await fetch(`${API}?${query}`, {
      headers: { "xi-api-key": key },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })
    if (res.ok) {
      const { signed_url: signedUrl } = await res.json()
      if (typeof signedUrl === "string") return json({ signedUrl })
    }
    // Only the status: the body can repeat the agent's ID or details of the account.
    console.error(`Voice session: ElevenLabs answered ${res.status}`)
  } catch (error) {
    console.error(`Voice session: ElevenLabs didn't answer (${error instanceof Error ? error.name : "unknown"})`)
  }
  return json({ error: "unavailable" }, 502)
}
