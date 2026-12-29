// Lets plain Node run the site's own TypeScript, so the voice scripts test the real code and not a copy of it.
// Import this first, then `await import("@/lib/voice/tools")`. Needs Node 22.15+ with --experimental-strip-types.
import { existsSync } from "node:fs"
import { registerHooks } from "node:module"
import { fileURLToPath, pathToFileURL } from "node:url"

const root = fileURLToPath(new URL("../../", import.meta.url))

registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context)
    const file = root + specifier.slice(2)
    if (file.endsWith(".json")) {
      return { url: pathToFileURL(file).href, format: "json", importAttributes: { type: "json" }, shortCircuit: true }
    }
    const found = [file, `${file}.ts`].find((f) => /\.\w+$/.test(f) && existsSync(f))
    return next(found ? pathToFileURL(found).href : specifier, context)
  },
})
