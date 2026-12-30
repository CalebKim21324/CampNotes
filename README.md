# Camp Notes

Jungle tier lists and builds from real games, in-depth champion guides by a jungler who climbed to Master, and answers to jungle questions.

**Live at [campnotes.lol](https://www.campnotes.lol)**

![The home page: a jungle path drawn camp by camp on the map](docs/screenshots/home.jpg)

| Tier list | Guides |
| --- | --- |
| ![The solo queue tier list, with each champion's win rate](docs/screenshots/tier-list.jpg) | ![Champion guides with their core builds and skill orders](docs/screenshots/guides.jpg) |

Built with Next.js, TypeScript and Tailwind CSS.

## Run it

```
pnpm install
pnpm dev
```

## Data

| Source | Used for |
| --- | --- |
| [Leaguepedia](https://lol.fandom.com) (CC BY-SA 3.0) | Pro picks, bans, results and items, and the featured junglers |
| [Riot API](https://developer.riotgames.com) | Solo queue games: North America, Emerald and above. Caleb's own rank on the About page |
| [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) | Champion and item names and images |

`pnpm data:pro` refreshes `data/pro.json` and `data/champions.json`. The first patch to include is set at the top of `scripts/fetch-pro-data.mjs`.

`pnpm data:soloq` samples ranked games played since its last run and rebuilds the solo queue tier list. It needs `RIOT_API_KEY` in `.env.local`. The [Solo queue data](.github/workflows/soloq-data.yml) workflow starts a run every 6 hours with the key from the repo's secrets. Each run samples for about 5½ hours and pushes what it has counted to `main` every 80 minutes and at the end, so the site gets new games every few hours. Pushes go through `scripts/push-data.sh`, which puts the bot's files on top of the newest `main` instead of rebasing, so nothing pushed in the meantime can make a run fail. The bot owns these files: don't commit them from a local run. `data/soloq-counts.json` holds per-champion totals for the last two patches, and `data/soloq.json` is the tier list the site reads. `data/soloq-builds.json` counts each jungler's runes, spells and items, plus starting items, core builds and skill order from each game's timeline, for the champion pages. Until a patch has 5,000 games, the site shows the patch before, or pro play only. To remake the tier list from the saved games without sampling, run the workflow by hand with "rebuild" checked. Scores and tiers follow [LOL.PS](https://lol.ps/en/statistics)'s; the details are at the top of `scripts/fetch-riot-soloq.mjs`.

`pnpm data:owner` writes Caleb's rank and top champions to `data/owner.json` for the About page. The same workflow runs it after sampling; until then the page shows a snapshot from `lib/owner.ts`.

`pnpm data:lolps` saves LOL.PS's own tier list to `data/lolps.json`, and `pnpm compare:lolps` lines it up against ours. Their numbers stay local and out of git.

`pnpm data:players` refreshes the junglers featured on the homepage: `data/players.json` and their photos in `public/players/`. What they've won, their champion art and their order are written by hand in `lib/players.ts`; events go by name, not logo, because Riot doesn't allow its logos without a license. Pro headshots belong to the LCK and Riot Games, and streamers' pictures come from their own channels. The blurbs are in `lib/players.ts`.

`scripts/make-rift-map.py` redraws the homepage map from Riot's minimap. It only needs running if the map changes.

`scripts/make-monsters.mjs` packs the game's monsters for the 3D pictures. It only needs running if Riot changes a model.

Tier rules live in `lib/tiers.ts`. Guide chapters live in `lib/guides.ts`. Jungle fundamentals live in `lib/fundamentals.ts`, and the reasons behind a rising star in `lib/rising.ts`. A fundamental marked `draft: true`, or a guide listed in `drafts` in `lib/guides.ts`, is a generic write-up waiting for Caleb's own take: it shows in `pnpm dev`, Vercel previews and local builds run with `SHOW_DRAFTS=1`, never on the live site (`lib/drafts.ts`). Check both when a new patch changes the jungle.

## Legal

Camp Notes isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
