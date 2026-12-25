// Asks Claude through the Claude Code CLI already signed in on this PC, so no API key is needed for private use.
// A public version would call the Claude API from a server instead.
import { spawn } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"

/** On Windows the npm shim can't be spawned without a shell, which mangles the schema's quotes, so find the real binary. */
function command() {
  if (process.platform !== "win32") return "claude"
  const exe = path.join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")
  return existsSync(exe) ? exe : "claude.exe"
}

/** One question, no tools, answered as JSON that fits `schema`. `images` are paths of jpg files to look at, in order. */
export function ask({ system, prompt, schema, images = [] }) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      command(),
      ["-p", ...(images.length ? ["--input-format", "stream-json", "--output-format", "stream-json", "--verbose"] : ["--output-format", "json"]), "--json-schema", JSON.stringify(schema), "--system-prompt", system, "--tools", "", "--strict-mcp-config", "--no-session-persistence"],
      // Outside the repo, so the project's own instructions for coding agents don't end up in the coach's head.
      { cwd: os.tmpdir(), stdio: ["pipe", "pipe", "pipe"], windowsHide: true },
    )
    let out = ""
    let err = ""
    // Otherwise a character split between two chunks comes out broken.
    child.stdout.setEncoding("utf8")
    child.stderr.setEncoding("utf8")
    child.stdout.on("data", (d) => (out += d))
    child.stderr.on("data", (d) => (err += d))
    child.on("error", (e) => reject(new Error(`Couldn't start Claude Code: ${e.message}`)))
    child.on("close", (code) => {
      try {
        // With pictures the reply comes as one JSON line per event, and the last one is the result.
        const reply = images.length ? out.trim().split("\n").map((l) => JSON.parse(l)).findLast((e) => e.type === "result") : JSON.parse(out)
        if (reply.is_error || !reply.structured_output) throw new Error(reply.result || "no structured answer")
        resolve(reply.structured_output)
      } catch (e) {
        reject(new Error(`Claude didn't answer (exit ${code}): ${e.message} ${err.slice(0, 300)}`))
      }
    })
    if (!images.length) return child.stdin.end(prompt)
    const pictures = images.map((file) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: readFileSync(file).toString("base64") } }))
    child.stdin.end(`${JSON.stringify({ type: "user", message: { role: "user", content: [...pictures, { type: "text", text: prompt }] } })}\n`)
  })
}
