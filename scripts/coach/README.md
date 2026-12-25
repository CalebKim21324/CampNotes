# Game review (private)

Studies NA's best junglers, then reviews one of your own ranked games against them: jungle macro first, a score out of 100,
and a frame by frame breakdown of the fights that went badly.

**Local only.** It runs on the personal Riot key, which can't be used for anything public, so `/review` only exists in
`pnpm dev`, and everything it saves stays in `.coach/`, which git ignores.

```
pnpm coach:fetch     # download recent games by top junglers (safe to stop and rerun)
pnpm coach:study     # learn what's normal, and what their plays had behind them
pnpm coach:learn     # both of the above, then test what it believes against games it hasn't read (daily)
pnpm coach:review    # review your newest ranked jungle game that has a recording
pnpm coach:review "C:\path\to\game.mp4"
pnpm coach:open      # then open http://localhost:3000/review (this PC only; plain pnpm dev is open to your home network)
```

| File | What it does |
| --- | --- |
| `riot.mjs` | Riot API, paced to leave room for the soloq-data workflow, and the games on disk |
| `map.mjs`, `read.mjs` | Turn a game into jungle decisions, each with the waves, lanes, timers and junglers around it |
| `reasons.mjs` | The likely reasons behind a gank, invade or objective |
| `measures.mjs`, `study.mjs` | What's normal for Challengers, and how plays went with and without each reason |
| `champions.json` | Each champion's strengths, weaknesses, game plan, lane priority and roaming |
| `learn.mjs`, `principles.mjs` | Reads new games play by play, and tests every principle on games it didn't come from |
| `grade.mjs` | How a decision went: did the odds of winning rise more in the next two minutes than they usually do from there? |
| `score.mjs` | A game's score: its rank among the studied Challenger games, from numbers that separate wins from losses |
| `fights.mjs`, `frames.py` | Cuts stills around each death or lost fight out of the recording, and reads them (needs Python with opencv) |
| `build.mjs` | Your runes and items, and when each was finished. Run it alone to add them to older reviews |
| `coach.md` | How the coach thinks, what it never comments on, and how it writes |
| `digest.mjs`, `ask.mjs`, `review.mjs` | The game as a written log, the questions to Claude, and the review |

**Daily learning** runs as the Windows task "CampNotes coach learning" at noon, or as soon as the PC is on after that. It
writes to `.coach/learn.log`. It uses the Claude plan signed in here.

**What the data can't show:** Flash and other summoner spells, ganks that ended with no kill, and waves (read from where
laners stand, once a minute). Reviews say "likely" where they infer.
