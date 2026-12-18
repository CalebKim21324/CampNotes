// Builds data/players.json and public/players/: the junglers featured on the homepage, their record this year and a photo.
// Records and pro headshots come from Leaguepedia (text is CC BY-SA 3.0, headshots belong to the LCK and Riot Games).
// Streamers' photos are their own channel pictures. Run with: pnpm data:players
import { readFileSync } from "node:fs"
import { mkdir, writeFile } from "node:fs/promises"

import { cargo, json, sleep } from "./leaguepedia.mjs"

/** `name` is the Leaguepedia page. The order here is the order on the site. */
const FEATURED = [
  { name: "Canyon", channel: "https://www.sooplive.com/station/rjsqn0618", photo: "leaguepedia" },
  { name: "Sharvel", channel: "https://www.sooplive.com/station/sahkkk", photo: "leaguepedia" },
  { name: "Inspired", channel: "https://www.twitch.tv/inspiredlol_", photo: "leaguepedia" },
  { name: "NattyNatt", channel: "https://www.twitch.tv/nattynattlol", photo: "channel" },
  { name: "Agurin", channel: "https://www.twitch.tv/agurin", photo: "channel" },
  { name: "Clid", channel: "https://www.youtube.com/@clid123", photo: "channel" },
]
const YEAR = new Date().getUTCFullYear()
const PHOTO_WIDTH = 320

const names = FEATURED.map((f) => `'${f.name}'`).join(",")
const info = await cargo({
  tables: "Players=P",
  fields: "P.OverviewPage=page,P.Team=team,P.FavChamps=favorites",
  where: `P.OverviewPage IN (${names})`,
})
await sleep(2500)
const games = await cargo({
  tables: "ScoreboardPlayers=SP,ScoreboardGames=SG",
  join_on: "SP.GameId=SG.GameId",
  fields: "SP.Link=player,SP.PlayerWin=win",
  where: `SP.Link IN (${names}) AND SG.DateTime_UTC >= '${YEAR}-01-01'`,
})
await sleep(2500)
const headshots = await cargo({ tables: "PlayerImages=I", fields: "I.FileName=file,I.Link=player", where: `I.Link IN (${names})` })

/** The newest headshot. File names look like "GEN Canyon 2026 Split 1.png". */
async function headshot(name) {
  const when = (file) => Number((file.match(/(\d{4}) Split (\d)/) ?? []).slice(1).join("")) || 0
  const [newest] = headshots.filter((h) => h.player === name).sort((a, b) => when(b.file) - when(a.file))
  const qs = new URLSearchParams({ action: "query", format: "json", titles: `File:${newest.file}`, prop: "imageinfo", iiprop: "url", iiurlwidth: PHOTO_WIDTH })
  await sleep(2500)
  const { query } = await json(`https://lol.fandom.com/api.php?${qs}`)
  return Object.values(query.pages)[0].imageinfo[0].thumburl
}

/** The channel's profile picture, which Twitch and YouTube publish as the page's preview image. */
async function channelPicture(url) {
  const html = await (await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } })).text()
  const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
  return image?.replace(/=s\d+-/, `=s${PHOTO_WIDTH}-`)
}

const { champions } = JSON.parse(readFileSync("data/champions.json", "utf8"))
const idByName = new Map(Object.values(champions).map((c) => [c.name, c.id]))

await mkdir("public/players", { recursive: true })
const players = []
for (const { name, channel, photo } of FEATURED) {
  const p = info.find((r) => r.page === name)
  if (!p) throw new Error(`${name} not found on Leaguepedia`)
  const res = await fetch(photo === "channel" ? await channelPicture(channel) : await headshot(name))
  const type = res.headers.get("content-type") ?? ""
  if (!res.ok || !type.startsWith("image/")) throw new Error(`No photo for ${name}: ${res.status} ${type}`)
  const file = `${name.toLowerCase()}.${type.split("/")[1].replace("jpeg", "jpg")}`
  await writeFile(`public/players/${file}`, Buffer.from(await res.arrayBuffer()))

  const played = games.filter((g) => g.player === name)
  players.push({
    name,
    channel,
    photo: `/players/${file}`,
    // Leaguepedia tells same-named teams apart with a note, like "LYON (2024 American Team)".
    team: p.team?.replace(/\s*\(.*\)$/, "") || null,
    favorites: p.favorites.split(",").map((c) => idByName.get(c.trim())).filter(Boolean).slice(0, 4),
    games: played.length,
    wins: played.filter((g) => g.win === "Yes").length,
  })
}

await writeFile("data/players.json", JSON.stringify({ updated: new Date().toISOString().slice(0, 10), year: YEAR, players }, null, 1) + "\n")
for (const p of players) console.log(`${p.name}: ${p.team ?? "no team"}, ${p.wins} of ${p.games} won, ${p.photo}`)
