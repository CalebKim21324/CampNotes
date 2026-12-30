# Ask Camp Notes

A page at `/ask`. You type a jungle question and it answers in one to three sentences, using only what's on the site, with links to the pages it read. It isn't on the live site: there the page answers 404 and nothing links to it (`SHOW_UNRELEASED` in `lib/drafts.ts`). Run locally, it's in the top bar.

It grew out of a voice prototype, which only knew the tier list. Talking has since been taken out, and that prototype is only on the `voice-agent` branch. The folders here are still called `voice`.

## How it works

1. The page asks `POST /api/voice/session` for a signed URL. The ElevenLabs key stays on the server.
2. The browser connects to the agent with that URL. The agent is set to text only, so nothing asks for the microphone.
3. The agent has to call a tool before it states a fact. The tools run in the page, on data the site already has.
4. The answer shows with links to the pages its tools read.

| Tool | Reads |
|---|---|
| `get_tier_list` | junglers by tier or class, sorted by rank, win, pick or ban rate |
| `get_champion`, `compare_champions` | rates, tier and class of one or two champions |
| `get_build` | the runes, items, skill order and spells players run, next to what the guide recommends |
| `get_guide` | a champion's guide, by chapter |
| `get_fundamentals` | the jungle fundamentals, by topic |

- **It's grounded, not trained.** The model is a standard one (`claude-haiku-5-5`). It isn't taught anything about the game: each answer is looked up when it's asked.
- **Sessions end by themselves** after about 95 seconds. The next question starts another, which is told the last question and answer, so "And his runes?" still makes sense.
- **If no answer comes in 20 seconds,** it says so and puts the question back in the field.
- **New chat** clears the page and what the next question is told.

## Test results

`voice/eval/ask.json` has 20 questions. The scorer has no AI judge: it checks the facts asked for, and that every champion, item, rune and number in an answer came from a tool. Every answer was also read against the data by hand.

| | First run | Second run | Final run |
|---|---|---|---|
| Score as it ran | **15 of 20** | **15 of 20** | **16 of 20** |
| Read by hand | 13 | 17 | 18 |
| Marked again with the fixed scorer | 12 | 17 | 16 |
| Average answer | 52 words | 44 words | 48 words |
| Typical time to a finished answer | 1.5 s | 1.3 s | 1.3 s |
| Slowest | 2.4 s | 2.1 s | 2.0 s |

The three answers that were really wrong in the second run were fixed and asked again three times each: 9 of 9. That isn't a new score for all 20. Twenty questions asked once is a small sample, so a point or two either way means little.

### What failed and what fixed it

| What went wrong | Fix |
|---|---|
| Gave the common build and left out that the guide recommends another | The build tool returns both together |
| "Your lane needs priority" for "has priority" | The prompt says what priority means, and the scorer fails it |
| Buffs come back "at 5:00" for "5 minutes after they die" | The tool writes waits out in words |
| Gave the raptor route for an early gank as the one for a full clear | The tool says when each route is right |
| No warning on a build with few games | The warning comes last in the result, where it isn't missed |

### Found by using it, not by the score

- **It talked about its own notes.** After the 2 minutes it told the player about the "background note" it had been given. The note is now only the last question and answer, and 4 follow-ups in a row didn't mention it.
- **It contradicted itself.** Asked whether Graves is one of the best, it said he isn't in the top three and then gave rank 3. It's now a test question.
- **A second question sent too early got lost** or showed the first one's links. The page now waits for each answer.
- **A bug on the live site.** The same rune page was counted twice when its two secondary runes were picked in a different order, for 19 of 62 junglers. It's fixed here, and not on the live site yet.

### The final run

It ran on December 29, 2026, typed only, and with the private study of Challenger games loaded. Its answers can quote that study, so they aren't saved in the repo. The first two runs didn't have it.

- **Wrong:** it said "most" Kha'Zix players run a rune page that 29.9% run. The build tool now says when the top choice is under half, and the scorer fails it. That fix hasn't been asked live.
- **Too long:** how to gank on Lee Sin came to 4 sentences and 103 words. The facts were right. This isn't fixed.
- **Marked wrong, but fine by hand:** two answers were 5 and 10 words over the limit of 60, and one said "no head-to-head win rates", which the scorer didn't know. It does now.
- **Right but incomplete:** second crab or Drake left out that bot lane priority is also a reason to take Drake.

## Known issues

- The model is small and rewords what it reads, so a condition can still come out wrong. Answers with several conditions are the ones to check by hand.
- Answers that read two tools run long, and one still opened with "I'll check", which the prompt forbids.
- It was only tried in desktop Chrome, not on real phones or with real screen readers.
- The session route has no rate limit. A script could call it until the agent's 60 conversations a day or the account's credits run out.

## Run it

1. Put `ELEVENLABS_API_KEY` in `.env.local`, which git ignores.
2. `pnpm voice:push` creates or updates the agent and adds `ELEVENLABS_ASK_AGENT_ID` there.
3. `pnpm dev`, and open http://localhost:3000/ask. A production build only has the page with `SHOW_DRAFTS=1` set for both `pnpm build` and `pnpm start`.

`pnpm voice:test` checks the tools, the scorer and the runner offline. `pnpm voice:eval --label <name>` asks the live agent all 20 questions, for about 690 credits.

## Before it's public

1. A real rate limit on the session route.
2. A line about ElevenLabs on the privacy page.
3. Take `SHOW_UNRELEASED` off its page and links.
