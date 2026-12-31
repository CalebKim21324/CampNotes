/**
 * Fetches, and tries twice more when the connection drops. A build reads hundreds of files from Riot's servers, and one
 * dropped connection shouldn't fail it. Throws only if all three tries do.
 */
export async function steadyFetch(url: string, init?: RequestInit): Promise<Response> {
  for (let tries = 1; ; tries++) {
    try {
      return await fetch(url, init)
    } catch (error) {
      if (tries === 3) throw error
      await new Promise((done) => setTimeout(done, tries * 500))
    }
  }
}
