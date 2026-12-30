# Ask Camp Notes

A page at `/ask`. You type a jungle question and it answers in one to three sentences, using only what's on the site, with links to the pages it read. It isn't on the live site yet: without a Claude API key the page answers 404 there and nothing links to it (`ASK_IS_OPEN` in `lib/drafts.ts`). Run locally, it's in the top bar.

It grew out of a voice prototype, which only knew the tier list. Talking has since been taken out, and that prototype is only on the `voice-agent` branch. The folders here are still called `voice`.

## How it works

1. The page sends the question to `POST /api/ask`, with the last three questions and answers, so "And his runes?" still makes sense.
2. The server asks Claude, in one of two ways with the same prompt, tools and model:
   - **With a key** in `ASK_ANTHROPIC_KEY`, through the Claude API (`lib/voice/api.ts`). This is the only way that may answer visitors.
   - **Without one,** through the Claude Code that's signed in on this computer (`lib/voice/claude.ts`), on the owner's own plan. This only works there.
3. Claude gets the prompt (`voice/prompt.md`) and six tools (`voice/tools.json`), and nothing else: no files, no web, none of the owner's own settings. It has to call a tool before it states a fact.
4. The answer shows with links to the pages its tools read.

| Tool | Reads |
|---|---|
| `get_tier_list` | junglers by tier or class, sorted by rank, win, pick or ban rate |
| `get_champion`, `compare_champions` | rates, tier and class of one or two champions |
| `get_build` | the runes, items, skill order and spells players run, next to what the guide recommends |
| `get_guide` | a champion's guide, by chapter |
| `get_fundamentals` | the jungle fundamentals, by topic |

- **It's grounded, not trained.** The model is a standard one (`claude-sonnet-5-6`). It isn't taught anything about the game: each answer is looked up when it's asked.
- **It only answers its own page.** Requests from another site are refused, and on this computer also requests from anyone else on the network.
- **Visitors get 10 questions a day each,** and 40 together (`lib/voice/limit.ts`). That's counted in the server's memory, so it's roughly right and not exact. The spending limit on the key can't be passed.
- **The private study of Challenger games** is never part of a public answer: on Vercel it isn't read, and it isn't in the repo. What Claude is told about using it is in `voice/challengers.json`, and only goes along when the study is there, so visitors don't hear about it either.
- **One question gets six lookups.** Without that, "the builds of 24 champions" made 24 of them and cost about ten times as much as another.
- **If no answer comes in 30 seconds,** a limit is reached or Claude turns a question down, it says so and puts the question back in the field.
- **New chat,** or leaving the page, stops a question that's still being answered.

## Test results

`voice/eval/ask.json` has 20 questions. The scorer has no AI judge: it checks the facts asked for, and that every champion, item, rune and number in an answer came from a tool. Answers were also read against the data by hand.

| | First run | Final run | Final run, with the private study |
|---|---|---|---|
| Model | Haiku | Sonnet | Sonnet |
| Score as it ran | **15 of 20** | **20 of 20** | **56 of 60** (each question three times) |
| Marked again with the fixed scorer | 16 | 20 | 59 |
| Average answer | 41 words | 33 words | 32 words |
| Typical time to a finished answer | 2.5 s | 2.3 s | 2.3 s |
| Slowest | 8.5 s | 3.6 s | 4.8 s |

All of it ran on December 29, 2026. The first and last runs could quote the private study of Challenger games, so their answers aren't saved in the repo. The other one is in `voice/eval/results/ask-claude.json`.

- **What was wrong in the first run:** it left out the last step of a clear, said to invade when lanes are "pushed in", said bot lane "needs priority", and one answer was 64 words. The prompt is stricter about all four.
- **Why Sonnet:** on the same prompt, asked three times each, Haiku got 55 of 60 and Sonnet 56. Haiku's slowest answer took 8.0 seconds and Sonnet's 3.4.
- **The four misses in the last run:** three said the pro tier list can't be looked up, which is right and which the scorer didn't know. One was 62 words, 2 over the limit.
- The questions were also used to improve the prompt, so expect new ones to do a little worse.

### Before that, on ElevenLabs

Until December 29, 2026 the same prompt and tools ran as an ElevenLabs agent, on Haiku.

| | First run | Second run | Final run |
|---|---|---|---|
| Score as it ran | **15 of 20** | **15 of 20** | **16 of 20** |
| Read by hand | 13 | 17 | 18 |
| Average answer | 52 words | 44 words | 48 words |
| Typical time to a finished answer | 1.5 s | 1.3 s | 1.3 s |
| Slowest | 2.4 s | 2.1 s | 2.0 s |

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

## Known issues

- It rewords what it reads, so a condition can still come out wrong. Answers with several conditions are the ones to check by hand.
- It's slower than it was on ElevenLabs, since each question starts Claude Code again.
- It was only tried in desktop Chrome, not on real phones or with real screen readers.

## What a question costs on the API

The 20 questions cost **10.5 cents** through the API on December 29, 2026, so about half a cent each. The first ones cost up to 1.5 cents, because the prompt and the tools were read at full price. After that it was 0.1 to 0.6 cents, which holds as long as someone asks every 5 minutes. All 20 passed on that first run (`voice/eval/results/ask-api-first.json`). `pnpm voice:eval --api --label <name>` measures it again.

A review of the public version then found that Ask said the site doesn't give Baron's spawn time, though its page does, and that it told visitors about the private study. Both are fixed. After that the 20 questions passed again, **20 of 20 for 9.9 cents** (`voice/eval/results/ask-api-second.json`).

## Run it

1. Install Claude Code and sign in to it with `claude`, on a paid plan. Or put a Claude API key in `.env.local` as `ASK_ANTHROPIC_KEY=...`, which then pays for every question.
2. `pnpm dev`, and open http://localhost:3000/ask. A production build without a key only has the page with `SHOW_DRAFTS=1` set for both `pnpm build` and `pnpm start`.

`pnpm voice:test` checks the tools, the route, the limits, the scorer and the runner without asking Claude anything. `pnpm voice:eval --label <name>` asks all 20 questions on the plan, `--api` asks them through the API, and `--model` tries another model.

## Before it's public

1. A key from its own workspace in the Claude Console, with a monthly spending limit. The key goes in Vercel as `ASK_ANTHROPIC_KEY`, for Production only.
2. The 20 questions asked through the API, and their answers read.
3. Better, but not needed: a rate limit rule in Vercel's firewall for `/api/ask`, which stops a flood before it reaches the site.

To turn it off again, disable the key in the Console, which works at once. Taking it out of Vercel and deploying again also hides the page.
