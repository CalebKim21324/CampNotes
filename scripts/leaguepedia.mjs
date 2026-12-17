// Small client for Leaguepedia's Cargo API (lol.fandom.com), shared by the data scripts. Content is CC BY-SA 3.0.
const API = "https://lol.fandom.com/api.php"
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; jungle-tierlist-data/1.0)" }
const PAGE = 500

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function json(url, tries = 5) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { headers: HEADERS })
    const body = res.ok ? await res.json() : null
    if (body && !body.error) return body
    if (i === tries) throw new Error(`${res.status} ${JSON.stringify(body?.error ?? {})} for ${url}`)
    await sleep(15_000 * i) // Leaguepedia rate-limits bursts; back off.
  }
}

/** Every row of a query, page by page. */
export async function cargo(params) {
  const rows = []
  for (let offset = 0; ; offset += PAGE) {
    const qs = new URLSearchParams({ action: "cargoquery", format: "json", limit: PAGE, offset, ...params })
    const { cargoquery } = await json(`${API}?${qs}`)
    rows.push(...cargoquery.map((r) => r.title))
    if (cargoquery.length < PAGE) return rows
    await sleep(2500)
  }
}
