# Player lookup

Pages for looking up a jungler: what they do well, what costs them games, and which page here fixes it. The pages are finished. The lookup itself isn't connected, because it needs Riot's production key.

They aren't on the live site: there they answer 404 and nothing links to them (`SHOW_UNRELEASED` in `lib/drafts.ts`). Run locally, they're in the top bar under Players.

| Page | What it shows |
|---|---|
| `/players` | the field for a Riot ID, and the example in short |
| `/players/example` | a whole profile. The player and the games are made up, and the page says so |
| `/players/na/Name-TAG` | that player, once the lookup is connected. Until then it says it isn't open yet |

A profile has the rank, habits to work on and to keep, the most played champions next to their tier now, and recent games scored like the ones in the game review. North America only for now.

## What's left

1. `lookUp` in `lib/lookup/lookup.ts` is the only piece missing. It returns a `Player` or one of four problems: not connected, not found, no ranked jungle games, or too many lookups. Each already has its own message.
2. How habits are found in a player's games. The ones in the example only show the format.
3. A cache and a rate limit, so one visitor can't use up the key.
4. Take `SHOW_UNRELEASED` off the pages and links.

`pnpm lookup:test` checks how Riot IDs are read, the addresses, and that the example's numbers agree with each other.
