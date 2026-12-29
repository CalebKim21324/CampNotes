import { open, stat } from "node:fs/promises"
import path from "node:path"

import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { getReview } from "@/lib/reviews"

const CHUNK = 1024 * 1024
const missing = () => new Response("Not found", { status: 404 })

/** `bytes=0-499`, `bytes=500-` or `bytes=-500` as [first, last]. Undefined for no range, null for one that can't be met. */
function parseRange(header: string | null, size: number): [number, number] | null | undefined {
  // Anything that isn't one plain range is ignored, which HTTP allows: the whole file is the answer then.
  const match = header?.match(/^bytes=(\d*)-(\d*)$/)
  if (!match || (!match[1] && !match[2])) return undefined
  const [, from, to] = match
  const first = from ? Number(from) : Math.max(0, size - Number(to))
  const last = from && to ? Math.min(Number(to), size - 1) : size - 1
  return first > last ? null : [first, last]
}

/** Part of a file, read one piece at a time as the browser asks for it: recordings run to several gigabytes. */
function stream(file: string, first: number, last: number) {
  let handle: Awaited<ReturnType<typeof open>> | undefined
  let at = first
  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        try {
          handle ??= await open(/* turbopackIgnore: true */ file)
          const { bytesRead, buffer } = await handle.read(Buffer.allocUnsafe(Math.min(CHUNK, last - at + 1)), { position: at })
          at += bytesRead
          if (bytesRead) controller.enqueue(buffer.subarray(0, bytesRead))
          if (!bytesRead || at > last) {
            await handle.close()
            controller.close()
          }
        } catch (error) {
          await handle?.close().catch(() => {})
          throw error
        }
      },
      // Every seek drops the request before it.
      async cancel() {
        await handle?.close().catch(() => {})
      },
    },
    // Nothing is opened or read until someone asks, so a HEAD request leaves no file open.
    { highWaterMark: 0 },
  )
}

/** The recording a review names, for the player. Seeking works because browsers ask for the part they need. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!ON_THIS_COMPUTER) return missing()

  // The address only picks the review; the path always comes from that review's own file.
  const file = (await getReview((await params).id))?.video?.file
  if (!file || !path.isAbsolute(file) || path.extname(file).toLowerCase() !== ".mp4") return missing()
  const info = await stat(/* turbopackIgnore: true */ file).catch(() => null)
  if (!info?.isFile()) return missing()

  const headers: Record<string, string> = {
    "Accept-Ranges": "bytes",
    "Content-Type": "video/mp4",
    "Cache-Control": "no-store",
    // Other sites open in the same browser can't embed it.
    "Cross-Origin-Resource-Policy": "same-origin",
  }
  const range = parseRange(request.headers.get("range"), info.size)
  if (range === null) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${info.size}` } })
  const [first, last] = range ?? [0, info.size - 1]
  if (range) headers["Content-Range"] = `bytes ${first}-${last}/${info.size}`
  return new Response(stream(file, first, last), { status: range ? 206 : 200, headers })
}
