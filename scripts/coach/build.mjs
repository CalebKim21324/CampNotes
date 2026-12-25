// Your runes and items in a game, with when each item was finished. Only yours: nobody else's build or name is kept.
// review.mjs calls this for every new review. On its own it fills in reviews written before it existed:
//
//   node scripts/coach/build.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { COACH_DIR, REGIONAL, readGame, riot } from "./riot.mjs"

const CDN = "https://ddragon.leagueoflegends.com/cdn"
const json = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Data Dragon answered ${res.status}`)
  return res.json()
}

/** Data Dragon's items and runes for the patch a game was played on, so removed items keep their name and icon. */
const patches = new Map()
function namesFor(version) {
  const patch = version.split(".").slice(0, 2).join(".")
  if (!patches.has(patch)) {
    patches.set(
      patch,
      (async () => {
        const versions = await json("https://ddragon.leagueoflegends.com/api/versions.json")
        const v = versions.find((x) => x.startsWith(`${patch}.`)) ?? versions[0]
        const [items, trees] = await Promise.all([json(`${CDN}/${v}/data/en_US/item.json`), json(`${CDN}/${v}/data/en_US/runesReforged.json`)])
        return { v, items: items.data, trees }
      })(),
    )
  }
  return patches.get(patch)
}

/** When each item was first bought and kept, in seconds. A purchase that was undone doesn't count. */
function boughtAt(game, participantId) {
  const kept = []
  for (const e of game.frames.flatMap((f) => f.e)) {
    if (e.participantId !== participantId) continue
    if (e.type === "ITEM_PURCHASED") kept.push({ id: e.itemId, at: Math.round(e.timestamp / 1000) })
    if (e.type === "ITEM_UNDO" && e.beforeId) {
      const i = kept.findLastIndex((x) => x.id === e.beforeId)
      if (i >= 0) kept.splice(i, 1)
    }
  }
  return (id) => kept.find((x) => x.id === id)?.at ?? null
}

export async function readBuild(game, participantId) {
  const match = await riot(`${REGIONAL}/lol/match/v5/matches/${game.id}`, "match")
  const p = match?.info.participants.find((x) => x.participantId === participantId)
  if (!p) return null
  const { v, items, trees } = await namesFor(game.version)
  const at = boughtAt(game, participantId)

  // The same rules as the tier list's builds (scripts/fetch-riot-soloq.mjs), so both count the same items as finished.
  const boots = (id) => id !== 1001 && !!items[id]?.tags?.includes("Boots")
  const finished = (id) => !items[id]?.into?.length && (items[id]?.gold?.total ?? 0) >= 2200 && !items[id]?.tags?.includes("Consumable")
  const kind = (id) => (boots(id) ? "boots" : finished(id) ? "item" : "part")
  const order = (i) => (i.kind === "part" ? 1e6 : 0) + (i.at ?? 1e5)

  const rune = (id) => {
    const r = trees.flatMap((t) => t.slots.flatMap((s) => s.runes)).find((x) => x.id === id)
    return { id, name: r?.name ?? `Rune ${id}`, icon: r ? `${CDN}/img/${r.icon}` : "" }
  }
  const [primary, secondary] = p.perks.styles.map((s) => ({ tree: s.style, runes: s.selections.map((x) => x.perk) }))
  const tree = trees.find((t) => t.id === secondary.tree)
  return {
    runes: {
      page: [primary, secondary].map((s) => `${s.tree}:${s.runes.join(",")}`).join("|"),
      primary: primary.runes.map(rune),
      secondary: secondary.runes.map(rune),
      secondaryTree: { name: tree?.name ?? "", icon: tree ? `${CDN}/img/${tree.icon}` : "" },
    },
    // Six slots. The trinket and the jungle quest slot are the same every game.
    items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5]
      .filter(Boolean)
      .map((id) => ({ id, name: items[id]?.name ?? `Item ${id}`, icon: `${CDN}/${v}/img/item/${id}.png`, kind: kind(id), at: at(id) }))
      .sort((a, b) => order(a) - order(b)),
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const dir = path.join(COACH_DIR, "reviews")
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const review = JSON.parse(readFileSync(path.join(dir, f), "utf8"))
    if (review.build) continue
    const game = readGame(review.id)
    const me = game.participants.find((p) => p.championName === review.champion && p.teamPosition === "JUNGLE" && p.win === review.win)
    review.build = await readBuild(game, me.participantId)
    writeFileSync(path.join(dir, f), JSON.stringify(review, null, 1))
    console.log(review.id, review.champion, review.build.items.map((i) => `${i.name}${i.kind === "part" ? "" : ` ${Math.floor(i.at / 60)}:${String(i.at % 60).padStart(2, "0")}`}`).join(", "), "|", review.build.runes.page)
  }
}
