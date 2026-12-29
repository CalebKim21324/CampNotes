// When a learning run may start: never two at once, and nothing left to do once a day is finished. The lock is a named
// pipe and not a file: the system closes it when the process ends, however it ends, so a crash or a restart can't leave
// one behind that blocks every run after it.
import { createHash } from "node:crypto"
import net from "node:net"
import path from "node:path"

/** One lock for each folder, so a copy to try things on doesn't get in the way of the real one. */
function address(folder) {
  const name = `campnotes-coach-${createHash("sha256").update(path.resolve(folder).toLowerCase()).digest("hex").slice(0, 16)}`
  // Everywhere else the closest thing is a Linux socket without a file.
  return process.platform === "win32" ? `\\\\.\\pipe\\${name}` : `\0${name}`
}

/** A function that lets go of the lock, or null when another run has it. */
export function takeLock(folder) {
  return new Promise((resolve, reject) => {
    const server = net.createServer((caller) => caller.destroy())
    server.once("error", (error) => (error.code === "EADDRINUSE" ? resolve(null) : reject(error)))
    server.listen(address(folder), () => {
      // Holding it doesn't keep a finished run from ending.
      server.unref()
      resolve(() => new Promise((done) => server.close(done)))
    })
  })
}

/** The day a moment belongs to on this PC's clock, like 2026-12-25. A run past midnight counts for the day it started. */
export const dayOf = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
/**
 * How many games are still to be read today, out of `want`, or null when the day is finished. `day` is what earlier runs
 * noted. `byHand` means someone asked for this number, so asking for more than was read starts a finished day again.
 */
export const stillToRead = (day, want, byHand = false) => {
  const left = Math.max(0, want - (day?.read ?? 0))
  return day?.finished && !(byHand && left) ? null : left
}
