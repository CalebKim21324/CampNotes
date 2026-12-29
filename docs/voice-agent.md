# Voice agent

This describes the prototype on the `voice-agent` branch, as it was tested. The page has since become [Ask Camp Notes](ask.md), which knows the rest of the site and has its own agent.

A prototype at `/voice`. You press one button, ask about a jungler, and it answers out loud in one to three sentences, using only the Camp Notes solo queue data. Typing works too. It isn't linked from the site, is set to noindex, and hasn't been deployed.

## How it works

1. The button calls `POST /api/voice/session`. That route holds the ElevenLabs key and returns a signed URL for a private agent. The key never reaches the browser, and requests from other sites get a 403.
2. The page asks for the microphone.
3. The browser connects to ElevenLabs with the signed URL. The agent listens, and calls a tool whenever it needs a fact.
4. The tools run in the page, on a trimmed copy of `data/soloq.json` that the server sent with it. The agent waits for the result before it answers.
5. The session ends after 2 minutes.

| Tool | Gives |
|---|---|
| `get_tier_list(tier?, limit?)` | up to 10 junglers in order of overall rank |
| `get_champion(name)` | tier, rank, win rate, pick rate, ban rate, games |
| `compare_champions(a, b)` | both champions, who leads on what, and the gap |

- **Names:** nicknames come from a table. Misheard names are matched on spelling and sound, and only when one champion is clearly closest. Otherwise the tool says "not found" and offers up to three close names.
- **Few games:** under 500 games, the tool tells the agent to warn that the number is shaky.
- **Recreating the agent:** the prompt, tools and settings are in `voice/`. `pnpm voice:push` creates or updates the agent from them, then reads six settings back to check them.

## Test results

`voice/eval/questions.json` has 20 questions. `scripts/voice/score.mjs` marks each answer against `data/soloq.json` with fixed rules and no AI judge. It checks the facts asked for, every number said, the patch, the few games warning, the length, and that a tool was called first. The runs are text only and use the site's real tools.

| | First run | Second run |
|---|---|---|
| Score as it ran | **18 of 20** | **19 of 20** |
| Marked again with the fixed scorer | 19 of 20 | 20 of 20 |
| Average answer | 35 words | 26 words |
| Typical time to a finished answer | 1.2 s | 1.1 s |
| Slowest | 1.5 s | 1.3 s |

The score as it ran is the one that counts. Each answer in both runs was also checked against the data outside the scorer, one by one, and no stat was wrong in either. Twenty questions asked once is a small sample, so a point either way means little.

The second run also asked "Who's the most banned jungler?", kept out of the 20 because it was added after the first run. The scorer failed it, but the answer was right: it said it can't sort by ban rate.

### By voice

I tried it out loud on localhost after the second run. This was a hands-on try, not a scored one.

- It heard Wukong, Qiyana, Rek'Sai, Kha'Zix and Xin Zhao correctly, including Rek'Sai and Kha'Zix in one question.
- It stopped when I talked over it, and picked up again when I asked it to.
- Asked for someone who plays like Xin Zhao but is stronger, it said it only has tier, rank and win rate data and nothing on playstyle, and offered the A tier list. That was true of its tools but not of the site, which sorts junglers by class.

### What failed and what fixed it

| What went wrong | Whose fault | Fix |
|---|---|---|
| Asked for Lee Sin items, it rightly said it has none, but took 4 sentences | Agent | The prompt makes three the most it may say, counting apologies and offers |
| "Here are five A tier junglers" marked wrong | Scorer | A tier said before a list now belongs to the champions in it |
| "about 60% is off" marked wrong (second run) | Scorer | Reads it as a correction |
| "compare two of them" marked wrong (second run) | Scorer | Reads it as an offer |

### Found by review, not by the score

- **The microphone could stay on after Cancel.** If the connection hung, ElevenLabs' library kept a microphone of its own open, for almost 4 minutes in one test, while the page said it was off. The page now lends the library its own, so it can always turn it off.
- **Smaller page bugs.** Answers landed below the visible part of the page, and typed questions could be lost, asked twice, or hide the same words spoken later. A second check of those fixes found that scrolling the page up froze the transcript, which was one of the fixes' own doing, and it's fixed too.
- **Too many numbers to listen to.** One list read out ten. In the second run the two lists had one and two. Comparisons still have four or more.
- **"Most banned" could have been answered wrong.** The list tool only knows overall rank, and the true answer (Malphite) is ranked 60th. The tool and prompt now say so.
- **Names.** "Chiana" gave Shyvana's stats, and "top Darius" was flatly denied. On 242 made-up mishearings written before looking at the matcher, 201 were right, 40 not found and 1 wrong. After the fix it is 202, 40 and 0, but the one gained was added by name.

### Known issues

- Asked about "Kiana", it gives Qiyana's name and numbers but then mentions the misheard spelling. Two rewrites of the prompt improved this and didn't cure it.
- That last prompt change came after the second run. It was tried on that one question, not on all 20 again.
- It says Camp Notes only tracks tier, rank, rates and games. The site also has classes, runes, items, guides and fundamentals, which this agent can't see.
- Speech recognition, the voice and talking over an answer were only tried by hand, by one person on one computer. The scored runs are text only.
- The microphone fix depends on how this version of `@elevenlabs/react` works, and was only tested in desktop Chrome. Check it again after an update.
- The session route has no rate limit. A script could call it until the agent's 60 conversations a day or the account's credits run out.

## Run it

1. Put `ELEVENLABS_API_KEY` in `.env.local`, which git ignores.
2. `pnpm voice:push` creates the agent and adds `ELEVENLABS_AGENT_ID` there.
3. `pnpm build`, then `pnpm start`, and open http://localhost:3000/voice.

`pnpm voice:test` checks the tools, the scorer and the runner offline. `pnpm voice:eval --label <name>` asks the live agent all 20 questions, for about 680 credits. Add `--extra` for the extra one.

## What I'd do next

1. **Test it by voice.** Play recorded questions, champion names above all, and score what it heard as well as what it said.
2. **Ask each question several times,** to see how much the answers vary.
3. **Let the tier list sort by win, pick and ban rate,** so "most banned" gets an answer and not an apology.
4. **Give it the rest of the site:** classes, runes and items, guides and fundamentals, so "like Xin Zhao, but stronger" and "what do I build?" get answers.
5. **Before it's public:** a real rate limit, and a line about ElevenLabs on the privacy page.
