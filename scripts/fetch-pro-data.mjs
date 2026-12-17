// Builds data/pro.json and data/champions.json from public sources:
//   - Leaguepedia (lol.fandom.com) Cargo API: pro picks, bans, results, items. CC BY-SA 3.0.
//   - Riot Data Dragon: champion and item names, ids, images.
// Run with: pnpm data:pro
import { writeFile, mkdir } from "node:fs/promises"

/** First patch to include. Raise this when a new season starts. */
const FIRST_PATCH = "26.16"
const SINCE = "2026-08-01"

const API = "https://lol.fandom.com/api.php"
const DDRAGON = "https://ddragon.leagueoflegends.com"
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; jungle-tierlist-data/1.0)" }
const PAGE = 500

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const patchNumber = (p) => {
  const [major, minor] = p.split(".").map(Number)
  return major * 100 + minor
}
const list = (s, sep = ",") => (s ?? "").split(sep).map((x) => x.trim()).filter(Boolean)

async function json(url, tries = 5) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { headers: HEADERS })
    const body = res.ok ? await res.json() : null
    if (body && !body.error) return body
    if (i === tries) throw new Error(`${res.status} ${JSON.stringify(body?.error ?? {})} for ${url}`)
    await sleep(15_000 * i) // Leaguepedia rate-limits bursts; back off.
  }
}

async function cargo(params) {
  const rows = []
  for (let offset = 0; ; offset += PAGE) {
    const qs = new URLSearchParams({ action: "cargoquery", format: "json", limit: PAGE, offset, ...params })
    const { cargoquery } = await json(`${API}?${qs}`)
    rows.push(...cargoquery.map((r) => r.title))
    if (cargoquery.length < PAGE) return rows
    await sleep(2500)
  }
}

const where = `T.TournamentLevel='Primary' AND SG.DateTime_UTC >= '${SINCE}'`

const rawGames = await cargo({
  tables: "ScoreboardGames=SG,Tournaments=T",
  join_on: "SG.OverviewPage=T.OverviewPage",
  fields:
    "SG.GameId=id,SG.Patch=patch,SG.DateTime_UTC=date,T.Name=event,T.Region=region,SG.Team1Picks=p1,SG.Team2Picks=p2,SG.Team1Bans=b1,SG.Team2Bans=b2",
  where,
  order_by: "SG.DateTime_UTC DESC,SG.GameId",
})
await sleep(2500)
const rawPlayers = await cargo({
  tables: "ScoreboardPlayers=SP,ScoreboardGames=SG,Tournaments=T",
  join_on: "SP.GameId=SG.GameId,SG.OverviewPage=T.OverviewPage",
  fields:
    "SP.GameId=id,SP.Champion=champion,SP.Link=player,SP.Team=team,SP.TeamVs=vs,SP.PlayerWin=win,SP.Items=items,SP.KeystoneRune=rune,SP.Kills=k,SP.Deaths=d,SP.Assists=a",
  where: `${where} AND SP.Role='Jungle'`,
  order_by: "SG.DateTime_UTC DESC,SP.UniqueLine",
})

const games = new Map()
for (const g of rawGames) {
  if (!g.patch || patchNumber(g.patch) < patchNumber(FIRST_PATCH)) continue
  games.set(g.id, {
    patch: g.patch,
    date: g.date.slice(0, 10),
    event: g.event,
    picks: [...list(g.p1), ...list(g.p2)],
    bans: [...list(g.b1), ...list(g.b2)].filter((b) => b !== "None"),
  })
}
const seen = new Set()
const players = rawPlayers.filter((p) => {
  const key = `${p.id}|${p.team}`
  if (!games.has(p.id) || seen.has(key)) return false
  return seen.add(key)
})

// ---- Riot static data ----
const versions = await json(`${DDRAGON}/api/versions.json`)
const version = versions[0]
const champs = Object.values((await json(`${DDRAGON}/cdn/${version}/data/en_US/champion.json`)).data)
const items = Object.values(
  Object.fromEntries(
    Object.entries((await json(`${DDRAGON}/cdn/${version}/data/en_US/item.json`)).data)
      .filter(([, i]) => i.maps?.["11"] && i.gold.total > 0)
      .reverse() // keep the lowest id when a name repeats
      .map(([id, i]) => [i.name, { id, name: i.name, total: i.gold.total, into: i.into ?? [], tags: i.tags }]),
  ),
)
const norm = (s) => s.toLowerCase().replace(/&.*$/, "").replace(/[^a-z0-9]/g, "")
const champByName = new Map(champs.map((c) => [norm(c.name), c]))
const itemByName = new Map(items.map((i) => [norm(i.name), i]))

/** Wiki names carry disambiguation, e.g. "Yike (Martin Sundelin)". */
const plain = (s) => s.replace(/ \(.*\)$/, "")

const missing = new Set()
const champOf = (name) => {
  const c = champByName.get(norm(name))
  if (!c) missing.add(`champion ${name}`)
  return c
}
/** Finished items only: boots, and anything that no longer builds into something else. */
function finished(name) {
  const i = itemByName.get(norm(name))
  if (!i) return missing.add(`item ${name}`), null
  if (i.tags.includes("Boots")) return i.total >= 900 ? { ...i, boots: true } : null
  return i.total >= 2000 && i.into.length === 0 ? i : null
}

// ---- Aggregate one slice of games ----
function build(gameFilter) {
  const ids = new Set([...games].filter(([, g]) => gameFilter(g)).map(([id]) => id))
  const total = ids.size
  const picksAnywhere = new Map()
  const bans = new Map()
  const bump = (m, k) => m.set(k, (m.get(k) ?? 0) + 1)
  for (const id of ids) {
    for (const p of games.get(id).picks) bump(picksAnywhere, norm(p))
    for (const b of new Set(games.get(id).bans)) bump(bans, norm(b))
  }

  const byChamp = new Map()
  for (const p of players) {
    if (!ids.has(p.id)) continue
    const c = champOf(p.champion)
    if (!c) continue
    const e = byChamp.get(c.id) ?? { c, games: 0, wins: 0, k: 0, d: 0, a: 0, items: new Map(), boots: new Map(), runes: new Map(), players: new Map() }
    const win = p.win === "Yes"
    e.games++
    e.wins += win
    for (const x of ["k", "d", "a"]) e[x] += Number(p[x]) || 0
    for (const i of new Set(list(p.items, ";"))) {
      const item = finished(i)
      if (!item) continue
      const m = item.boots ? e.boots : e.items
      const row = m.get(item.id) ?? { id: item.id, name: item.name, games: 0, wins: 0 }
      row.games++
      row.wins += win
      m.set(item.id, row)
    }
    if (p.rune) bump(e.runes, p.rune)
    const pl = e.players.get(p.player) ?? { name: plain(p.player), games: 0, wins: 0 }
    pl.games++
    pl.wins += win
    e.players.set(p.player, pl)
    byChamp.set(c.id, e)
  }

  const top = (m, n) => [...m.values()].sort((a, b) => b.games - a.games || b.wins - a.wins).slice(0, n)
  const round = (x) => Math.round(x * 1000) / 10

  const champions = [...byChamp.values()].map((e) => {
    const key = norm(e.c.name)
    const anywhere = Math.max(picksAnywhere.get(key) ?? e.games, e.games)
    const banned = bans.get(key) ?? 0
    return {
      id: e.c.id,
      games: e.games,
      wins: e.wins,
      winRate: round(e.wins / e.games),
      pickRate: round(e.games / total),
      banRate: round(banned / total),
      /** Share of this champion's picks that were jungle (flex picks are below 100). */
      jungleShare: round(e.games / anywhere),
      kda: Math.round(((e.k + e.a) / Math.max(e.d, 1)) * 10) / 10,
      items: top(e.items, 6),
      boots: top(e.boots, 2),
      runes: [...e.runes].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name, n]) => ({ name, games: n })),
      players: top(e.players, 4),
    }
  })
  const dates = [...ids].map((id) => games.get(id).date).sort()
  const patches = [...new Set([...ids].map((id) => games.get(id).patch))].sort((a, b) => patchNumber(a) - patchNumber(b))
  return { games: total, from: dates[0], to: dates.at(-1), patches, champions: champions.sort((a, b) => b.games - a.games) }
}

const recent = {}
for (const p of players) {
  const c = champOf(p.champion)
  const g = games.get(p.id)
  if (!c || (recent[c.id] ??= []).length >= 8) continue
  const enemy = players.find((o) => o.id === p.id && o !== p)
  recent[c.id].push({
    player: plain(p.player),
    team: plain(p.team),
    vs: plain(p.vs),
    enemy: enemy ? (champOf(enemy.champion)?.id ?? null) : null,
    win: p.win === "Yes",
    kda: `${p.k}/${p.d}/${p.a}`,
    items: list(p.items, ";").map(finished).filter(Boolean).map(({ id, name }) => ({ id, name })),
    date: g.date,
    event: g.event,
    patch: g.patch,
  })
}

const pro = {
  updated: new Date().toISOString().slice(0, 10),
  slices: {
    worlds: build((g) => g.event.startsWith("Worlds 2026")),
    all: build(() => true),
  },
  recent,
}

await mkdir("data", { recursive: true })
await writeFile("data/pro.json", JSON.stringify(pro, null, 1) + "\n")
await writeFile(
  "data/champions.json",
  JSON.stringify(
    { version, champions: Object.fromEntries(champs.map((c) => [c.id, { id: c.id, name: c.name, title: c.title, tags: c.tags }])) },
    null,
    1,
  ) + "\n",
)

console.log(`Data Dragon ${version}`)
for (const [k, s] of Object.entries(pro.slices))
  console.log(`${k}: ${s.games} games, patches ${s.patches.join(", ")}, ${s.from} to ${s.to}, ${s.champions.length} jungle champions`)
console.log(`jungle rows: ${players.length} (expected ${games.size * 2})`)
if (missing.size) console.log("Not matched to Data Dragon:", [...missing].join("; "))
