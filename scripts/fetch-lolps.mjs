// Saves LOL.PS's NA Emerald+ jungle tier list to data/lolps.json (one request for this patch, one for the last),
// so pnpm compare:lolps can check the Riot API numbers in data/soloq.json against it.
// Run with: pnpm data:lolps
//
// The numbers belong to LOL.PS (PS Analytics). data/lolps.json is gitignored and the site never shows it.
import { writeFile } from "node:fs/promises"

const ORIGIN = "https://lol.ps"
const PAGE = "/en/statistics"
const REGION = { id: 3, name: "North America" } // 0 is Korea, 1 is Europe West
const EMERALD_AND_ABOVE = 2
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; jungle-tierlist-data/1.0)" }
const JUNGLE = 1

async function text(path) {
  const res = await fetch(ORIGIN + path, { headers: HEADERS })
  if (!res.ok) throw new Error(`${res.status} for ${path}`)
  return res.text()
}

// Stop if they ever close this page to crawlers.
const everyone = (await text("/robots.txt")).split(/user-agent:\s*/i).find((b) => b.trimStart().startsWith("*")) ?? ""
const disallowed = [...everyone.matchAll(/^disallow:\s*(\S+)/gim)].map((m) => m[1])
if (disallowed.some((rule) => PAGE.startsWith(rule))) throw new Error(`robots.txt no longer allows ${PAGE}`)

function between(html, start, end) {
  const from = html.indexOf(start)
  const to = html.indexOf(end, from)
  if (from < 0 || to < 0) throw new Error(`Page layout changed: "${start}" not found`)
  return html.slice(from + start.length, to)
}

/** Jungle rows for one patch, the newest by default. */
async function jungleRows(version) {
  const html = await text(`${PAGE}?region=${REGION.id}${version ? `&version=${version}` : ""}`)
  const query = html.match(/initialQuery:\{regionId:(\d+),versionId:(\d+),tierId:(\d+)/)
  const versionId = Number(query?.[2])
  const title = html.match(/<title>([^<]*)/)?.[1] ?? ""
  if (Number(query?.[1]) !== REGION.id || Number(query?.[3]) !== EMERALD_AND_ABOVE || !title.includes(REGION.name) || (version && versionId !== version))
    throw new Error(`Expected ${REGION.name}, Emerald and above${version ? `, version ${version}` : ""}. Got "${title}"`)
  // The rows are a JavaScript literal. Quote the keys and read them as JSON, so nothing on the page is executed.
  const literal = between(html, "tierlist:{rows:", ",updatedAtByLane:")
  const patches = [...new Map([...html.matchAll(/versionId:(\d+),description:"([\d.]+)"/g)].map((m) => [Number(m[1]), m[2]]))]
  return {
    patch: patches.find(([id]) => id === versionId)?.[1],
    // The page lists patches newest first.
    older: patches[patches.findIndex(([id]) => id === versionId) + 1],
    updated: html.match(/updatedAtByLane:\{[^}]*"1":"(\d{4}-\d{2}-\d{2})/)?.[1],
    rows: JSON.parse(literal.replace(/([{,])([A-Za-z]+):/g, '$1"$2":')).filter((r) => r.laneId === JUNGLE),
  }
}

const { patch, older, updated, rows } = await jungleRows()
if (!patch || !updated || !older) throw new Error("Couldn't read the patch, its date, or the patch before it")
const last = await jungleRows(older[0])
const lastPickRate = new Map(last.rows.map((r) => [r.championId, Number(r.pickRate)]))

const versions = await (await fetch("https://ddragon.leagueoflegends.com/api/versions.json")).json()
const dd = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${versions[0]}/data/en_US/champion.json`)).json()
const idByKey = new Map(Object.values(dd.data).map((c) => [Number(c.key), c.id]))

const champions = rows
  .map((r) => ({
    id: idByKey.get(r.championId),
    name: r.championInfo.nameUs,
    tier: r.opTier,
    rank: r.ranking,
    score: Number(r.opScore),
    games: r.count,
    winRate: Number(r.winRate),
    pickRate: Number(r.pickRate),
    lastPickRate: lastPickRate.get(r.championId) ?? null,
    banRate: Number(r.banRate),
  }))
  .sort((a, b) => a.rank - b.rank)

const bad = champions.filter((c) => !c.id || !(c.tier >= 1 && c.tier <= 5) || !(c.winRate > 0 && c.winRate < 100))
if (champions.length < 30 || bad.length) throw new Error(`Unexpected rows: ${champions.length} junglers, bad: ${JSON.stringify(bad)}`)

const games = Math.round(champions[0].games / (champions[0].pickRate / 100))
const out = { source: `${ORIGIN}${PAGE}?region=${REGION.id}`, region: REGION.name, rank: "Emerald and above", patch, lastPatch: last.patch, updated, games, champions }
await writeFile("data/lolps.json", JSON.stringify(out, null, 1) + "\n")
console.log(`${REGION.name}, patch ${patch} against ${last.patch}, updated ${updated}: ${champions.length} junglers from about ${games.toLocaleString("en-US")} games`)
