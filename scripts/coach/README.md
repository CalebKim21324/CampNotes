# Game review (private)

Studies NA's best junglers, then reviews one of your own ranked games against them: jungle macro first, a score out of 100,
and a frame by frame breakdown of the fights that went badly.

**Local only.** It runs on the personal Riot key, which can't be used for anything public, so `/review` only opens in
`pnpm dev` or a local build run with `SHOW_DRAFTS=1`, and everything it saves stays in `.coach/`, which git ignores.

```
pnpm coach:fetch     # download recent games by top junglers (safe to stop and rerun)
pnpm coach:study     # learn what's normal, and what their plays had behind them
pnpm coach:learn     # both of the above, then test what it believes against games it hasn't read (daily, see below)
pnpm coach:review    # review your newest ranked jungle game that has a recording
pnpm coach:review "C:\path\to\game.mp4"
pnpm coach:auto      # review every new ranked jungle game that is ready (runs by itself, see below)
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
| `choose.mjs` | Which games to read next: the focus players' new ones, then the ones that can settle the most |
| `grade.mjs` | How a decision went: did the odds of winning rise more in the next two minutes than they usually do from there? |
| `trust.mjs` | Which principles have earned a place in reviews, and who each one holds for |
| `blind.mjs` | Marks the moments that count most a second time, with the log cut off at the decision |
| `style.mjs` | What the two focus players do differently from the other Challengers |
| `diary.mjs` | Writes `.coach/learned.md` and `.coach/guide-ideas.md` |
| `lock.mjs` | One learning run at a time, and one finished run a day |
| `learn.test.mjs` | Tests for the choosing, the lock, the set-aside games and the trust rule: `node --test scripts/coach/learn.test.mjs` |
| `score.mjs` | A game's score: its rank among the studied Challenger games, from numbers that separate wins from losses |
| `fights.mjs`, `frames.py` | Cuts stills around each death or lost fight out of the recording, and reads them (needs Python with opencv) |
| `build.mjs` | Your runes and items, and when each was finished. Run it alone to add them to older reviews |
| `auto.mjs`, `recordings.mjs` | Review new games by themselves, once their recording is saved |
| `coach.md` | How the coach thinks, what it never comments on, and how it writes |
| `digest.mjs`, `ask.mjs`, `review.mjs` | The game as a written log, the questions to Claude, and the review |

**Daily learning** runs as the Windows task "CampNotes coach learning". It writes to `.coach/learn.log` and uses the Claude
plan signed in here. The task can start it as often as you like: a start does nothing when today's games are already read or
another run is still going, and picks up where the last one stopped when it was cut short by the plan's limit, a crash or no
internet. To read more than the daily number:

```
$env:READ=80; pnpm coach:learn       # 80 today instead of 40, also when today is already finished
$env:READ="all"; pnpm coach:learn    # every game not read yet. Stops cleanly at the plan's limit: run it again to go on
```

**Automatic reviews** run as the Windows task "CampNotes auto review", which looks for new games every 10 minutes. It only
takes ranked solo queue games you jungled, waits until Medal has saved the recording, and never starts while you're in a
game. A review that fails is tried again an hour later. It writes to `.coach/auto.log`, and only when something happens.

## How it learns

Claude isn't trained or fine-tuned. What grows is a book of principles, each with every moment it was tested on. The only
thing fitted to data is the model of the odds of winning, a logistic regression refitted on every run.

1. **Choosing.** Every principle says which signals its situation needs, such as "drake is up" and "their jungler just died".
   Code looks for those in all unread games. The two focus players' new games are always read first. The rest of the day goes
   to the games where principles with the least behind them are likely to come up, spread over players and champions.
2. **Reading.** Claude reads a game play by play and says where each principle's situation came up and whether the player
   followed it, never whether it worked. A few questions a day also ask for one new idea, on the topics with the fewest.
3. **Grading.** Code works out whether the odds of winning rose more than usual in the two minutes after.
4. **Trusting.** A quarter of all games, picked by a hash of their id, is set aside. They never suggest a principle or make
   one look good. A principle is trusted when following it beat not following it in the other games by more than luck
   explains (whole games are drawn again and again, and the bar rises with every principle ever tried), and the set-aside
   games then point the same way. Only trusted ones get into reviews.
5. **Looking again.** Claude knows how a play ended when it reads a whole game, which can color what it calls "followed". So
   for principles close to being trusted, moments are marked again from a log that stops at the decision, the set-aside
   games first. That mark then counts instead of the first one.
6. **Whose it is.** Everything is counted for the two focus players, for the others, and together. What holds only for the two
   is kept as their style instead of being dropped, and says so in a review.

What does no good, or never comes up, is dropped. It keeps being judged, and comes back if the evidence turns.

After every run it writes two files for you to read. `.coach/learned.md` is the diary: what was confirmed, dropped or is now in
doubt, what's still open, and what the two focus players do differently. `.coach/guide-ideas.md` has a suggested line for the
guides for each trusted principle, with its evidence. Nothing here ever changes a guide. Both are written anew each time, so
don't edit them by hand.

To keep a principle out of reviews after checking it yourself, add `"doubt": "why"` to it in `.coach/principles.json`.
`.coach/runs.json` keeps what each day read and how much of the plan that took.

`COACH_DIR` points all of it at another folder, to try something on a copy.

**What the data can't show:** Flash and other summoner spells, ganks that ended with no kill, and waves (read from where
laners stand, once a minute). Reviews say "likely" where they infer.
