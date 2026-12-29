# Player lookup

Pages for going back over a jungler's ranked games. The pages are finished. Looking up anyone but Caleb isn't connected yet, because it needs Riot's production key.

They aren't on the live site: there they answer 404 and nothing links to them (`SHOW_UNRELEASED` in `lib/drafts.ts`). Run locally, they're in the top bar under Players.

| Page | What it shows |
|---|---|
| `/players` | the field for a Riot ID, and Caleb's page in short |
| `/players/na/Name-TAG` | that player. Until the lookup is connected it says it isn't open yet |
| `/players/na/Name-TAG/NA1_123` | one of their games in full, the same review as `/review` |

A profile has the recent games first, each scored and opening its review, then the champions in those games next to their tier now, then the habits they add up to. North America only for now.

## Caleb's page

`/players/na/Klove-Caleb` is the example, and says so. The rank comes from `data/owner.json`. The games and habits come from `.coach/`, which only exists on his computer and git ignores: they were fetched with a personal Riot key, which isn't allowed to serve the public. `ON_THIS_COMPUTER` in `lib/drafts.ts` keeps them there, and a test checks it.

The habits are in `.coach/profile.json`, written by hand from counts over the reviewed games. New games show up on the page by themselves, but the habits don't change until that file does.

## What's left

1. `lookUp` and `lookUpGame` in `lib/lookup/lookup.ts` for everyone else. `lookUp` returns a `Player` or one of four problems: not connected, not found, no ranked jungle games, or too many lookups. Each already has its own message.
2. Finding habits without anyone writing them down.
3. A cache and a rate limit, so one visitor can't use up the key.
4. Take `SHOW_UNRELEASED` off the pages and links.

`pnpm lookup:test` checks how Riot IDs are read, the addresses, how Caleb's page is put together, and that his games stay on his computer.
