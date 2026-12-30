import Anthropic from "@anthropic-ai/sdk"

import { AskError, briefing, deadline, EFFORT, MAX_TURNS, MODEL, promptFor, type Question, type Tools } from "@/lib/voice/ask"

/*
 * Asks Claude through the Claude API, which is paid by the question and may answer visitors. The key has a name of its own,
 * so nothing else on the owner's computer that looks for an Anthropic key can start spending it.
 */
export const apiKey = () => process.env.ASK_ANTHROPIC_KEY

/** An answer is 60 words at most. The rest is room to think before it. */
const MAX_TOKENS = 2048
/** More than any normal question needs. Without it, "the builds of all S and A tiers" costs ten times as much as another. */
const MAX_CALLS = 6

type Message = Anthropic.Beta.Messages.BetaMessageParam
type Block = Anthropic.Beta.Messages.BetaContentBlock
export type Usage = Anthropic.Beta.Messages.BetaUsage

/** What the tools answered. Only the first `left` calls are made. */
async function results(content: Block[], tools: Tools, left: number): Promise<Message> {
  const calls = content.filter((block) => block.type === "tool_use")
  return {
    role: "user",
    content: await Promise.all(
      calls.map(async ({ id, name, input }, i) => {
        const result = { type: "tool_result" as const, tool_use_id: id }
        try {
          if (i >= left) throw new Error("That is too much to look up for one question. Answer with what you have, and say it's all you could look up at once")
          if (!Object.hasOwn(tools, name)) throw new Error("There is no such tool")
          return { ...result, content: await tools[name](input) }
        } catch (error) {
          return { ...result, content: String(error), is_error: true }
        }
      }),
    ),
  }
}

/** Out of credit, over the limit set on the key's workspace, or too many questions at once. Those limits come as a 400. */
const isLimit = (error: unknown) =>
  error instanceof Anthropic.APIError && (error.status === 429 || error.status === 402 || /credit balance|specified (workspace )?API usage limits/i.test(error.message))

interface ApiQuestion extends Question {
  /** Told what each turn took. */
  used?: (usage: Usage) => void
  /** Tests put a pretend API here. */
  fetch?: typeof globalThis.fetch
}

/** Asks one question and gives back the answer. Fails with an AskError. */
export async function askApi({ question, history, tools, study, signal, model = MODEL, used, fetch }: ApiQuestion): Promise<string> {
  // Nothing from the environment but the key, so an account that's set up on this computer isn't mixed in.
  const client = new Anthropic({ apiKey: apiKey(), authToken: null, baseURL: "https://api.anthropic.com", maxRetries: 1, fetch })
  const messages: Message[] = [{ role: "user", content: promptFor(question, history) }]
  const until = deadline(signal)
  const { prompt, tools: definitions } = briefing(study)
  let calls = 0
  try {
    for (let turn = 0; turn < MAX_TURNS; turn++) {
      const reply = await client.beta.messages.create(
        {
          model,
          max_tokens: MAX_TOKENS,
          output_config: { effort: EFFORT },
          // Kept for 5 minutes together with the tools, which makes them 20 times cheaper to send again.
          system: [{ type: "text", text: prompt, cache_control: { type: "ephemeral" } }],
          tools: definitions as Anthropic.Beta.Messages.BetaTool[],
          messages,
          // A question that's turned down by mistake gets a second try on another model.
          fallbacks: "default",
          betas: ["server-side-fallback-2026-07-01"],
        },
        { signal: until },
      )
      used?.(reply.usage)
      if (reply.stop_reason === "refusal") throw new AskError("refused", `Claude turned it down (${(reply.stop_details?.type === "refusal" && reply.stop_details.category) || "no reason given"})`)
      if (reply.stop_reason === "tool_use") {
        // Exactly as it came, or the next turn is rejected.
        messages.push({ role: "assistant", content: reply.content }, await results(reply.content, tools, MAX_CALLS - calls))
        calls += reply.content.filter((block) => block.type === "tool_use").length
        continue
      }
      const answer = reply.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("").trim()
      if (reply.stop_reason !== "end_turn" || !answer) throw new AskError("unavailable", `Claude gave no whole answer (${reply.stop_reason})`)
      return answer
    }
    throw new AskError("unavailable", `Claude was still looking things up after ${MAX_TURNS} turns`)
  } catch (error) {
    if (error instanceof AskError) throw error
    throw new AskError(isLimit(error) ? "limit" : "unavailable", `The Claude API gave no answer: ${error instanceof Error ? error.message.slice(0, 200) : error}`)
  }
}
