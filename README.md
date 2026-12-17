# Camp Notes

Jungle tier lists built on real games, and in-depth champion guides by a Master jungler.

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
| [LOL.PS](https://lol.ps/en) | Solo queue tiers and stats, until the Riot API is connected |
| [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) | Champion and item names and images |

`pnpm data:pro` refreshes `data/pro.json` and `data/champions.json`. The first patch to include is set at the top of `scripts/fetch-pro-data.mjs`.

`pnpm data:soloq` fetches North America solo queue stats for this patch and the last one into `data/soloq.json`. That file belongs to LOL.PS, so it stays out of git. Without it, the site shows pro play only.

`pnpm data:players` refreshes the junglers featured on the homepage: `data/players.json` and their photos in `public/players/`. Pro headshots belong to the LCK and Riot Games, and streamers' pictures come from their own channels. The blurbs are in `lib/players.ts`.

`scripts/make-rift-map.py` redraws the homepage map from Riot's minimap. It only needs running if the map changes.

Tier rules live in `lib/tiers.ts`. Guide chapters live in `lib/guides.ts`. Jungle fundamentals live in `lib/fundamentals.ts`, and the reasons behind a rising star in `lib/rising.ts`. Check both when a new patch changes the jungle.

## Legal

Camp Notes isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
