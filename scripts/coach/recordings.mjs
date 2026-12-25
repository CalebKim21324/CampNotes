// Finds the recording of a game. Recordings are only ever read: never moved, changed or uploaded.
import { existsSync, readdirSync, statSync } from "node:fs"
import path from "node:path"

const RECORDINGS = process.env.RECORDINGS || "C:/Medal/Clips/League of Legends"

/** Medal names files by when recording began: ...20261216004242959.mp4 is Dec 16, 2026, 00:42:42.959, local time. */
export function recordedAt(file) {
  const m = path.basename(file).match(/(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d{3})\.mp4$/)
  return m ? +new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6], +m[7]) : null
}

/** Every recording on this PC, with when it began and when it was last written to. */
export const recordings = () =>
  existsSync(RECORDINGS)
    ? readdirSync(RECORDINGS).map((f) => path.join(RECORDINGS, f)).map((file) => ({ file, from: recordedAt(file), to: +statSync(file).mtime })).filter((r) => r.from)
    : []

/** The recording has to cover most of the game: a short clip from the middle of it doesn't count. */
export const covers = (game) => (r) => r.from < game.start + 180e3 && r.to > game.end - 180e3
