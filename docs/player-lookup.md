# Player lookup

Pages for going back over a jungler's ranked games. The pages are finished. Looking up anyone but Caleb isn't connected yet, because it needs Riot's production key.

Until then `/players` says it isn't open yet and shows an example with a made-up player. The field for a Riot ID, and every player's own address, only work on Caleb's computer (`ON_THIS_COMPUTER` in `lib/drafts.ts`). Anywhere else those addresses answer 404.

| Page | What it shows |
|---|---|
| `/players` | that it isn't open yet and the example in short. On Caleb's computer, the field for a Riot ID and his own page in short |
| `/players/example` | a made-up player's page, from `lib/lookup/made-up.ts`. Its games don't open |
| `/players/na/Name-TAG` | that player. Until the lookup is connected it says it isn't open yet |
| `/players/na/Name-TAG/NA1_123` | one of their games in full, the same review as `/review` |

A profile has the recent games first, each scored and opening its review, then the champions in those games next to their tier now, then the habits they add up to. North America only for now.

## Caleb's page

On his computer `/players/na/Klove-Caleb` is the example, and says so. It shows his peak rank, from `data/owner.json`; anyone else gets their rank now, since Riot doesn't say how high a player has been. The games and habits come from `.coach/`, which only exists on his computer and git ignores: they were fetched with a personal Riot key, which isn't allowed to serve the public. `ON_THIS_COMPUTER` in `lib/drafts.ts` keeps them there, and a test checks it.

The habits are in `.coach/profile.json`, which `scripts/coach/habits.mjs` writes again after every review. They're plain counts over the last 50 ranked jungle games, reviewed or not, held against the same counts for Challenger junglers, with no AI in it. Only what chance hardly explains is called a habit. When that's nothing, the section says so and how many games it looked at. Under it is everything that was counted, next to what's usual for Challenger junglers. The section is only left out when no games were counted. How it decides is in `scripts/coach/README.md`.

## What's left

1. `lookUp` and `lookUpGame` in `lib/lookup/lookup.ts` for everyone else. `lookUp` returns a `Player` or one of four problems: not connected, not found, no ranked jungle games, or too many lookups. Each already has its own message.
2. Habits for everyone else. The counting in `scripts/coach/habits.mjs` works for any player's games, but what it holds them against was studied with the personal key, so that has to be counted again with the production key first.
3. A cache and a rate limit, so one visitor can't use up the key.
4. Show the field to everyone, and let the players' addresses through: every place that checks `ON_THIS_COMPUTER` for the lookup. Then update the privacy page.

`pnpm lookup:test` checks how Riot IDs are read, the addresses, how Caleb's page is put together, that his games stay on his computer, and that the example adds up and can't be a real player.
