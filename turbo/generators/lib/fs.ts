import { execSync } from "node:child_process"
import { existsSync, readdirSync, rmSync } from "node:fs"

export function rmDirIfExists(path: string) {
  if (existsSync(path)) {
    rmSync(path, { recursive: true, force: true })
  }
}

export function listChildDirs(path: string): string[] {
  if (!existsSync(path)) return []
  return readdirSync(path, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
}

export function runPnpmInstall(root: string, message: string) {
  try {
    execSync("pnpm install", { cwd: root, stdio: "inherit" })
  } catch {
    return "pnpm install failed — run it manually"
  }
  return message
}
