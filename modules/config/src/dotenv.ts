import { existsSync } from "node:fs"
import { resolve } from "node:path"

import { config as loadDotenv } from "dotenv"

/**
 * Load `.env` then `.env.local` into `process.env` without overriding
 * already-set variables. Pulumi/ESC injects env at deploy — this is local only.
 */
export function loadDotenvFiles(
  cwd: string = process.cwd(),
  env: Record<string, string | undefined> = process.env
): void {
  const files = [".env", ".env.local"]
  for (const file of files) {
    const path = resolve(cwd, file)
    if (!existsSync(path)) continue
    loadDotenv({
      path,
      processEnv: env as NodeJS.ProcessEnv & Record<string, string>,
      override: false,
    })
  }
}
