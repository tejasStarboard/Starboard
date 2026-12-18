#!/usr/bin/env npx tsx
/**
 * Start a single federated remote with the shell/auth stack and the
 * domain services that remote actually calls.
 *
 * Usage:
 *   pnpm dev:remote quotes-mfe
 *   pnpm dev:remote quotes
 *   pnpm dev:remote quotes-mfe --dry-run
 *   pnpm dev:remote quotes-mfe --extra @workspace/email-sync-svc
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "../..")

const PLATFORM_FILTERS = [
  "@workspace/gateway",
  "@workspace/platform-auth",
  "@workspace/platform-feature-flags",
] as const

/** Gateway `/api/v1/<segment>` → `services/<name>` when the names differ. */
const API_SEGMENT_TO_SERVICE: Record<string, string | null> = {
  admin: null, // handled by platform-auth
  emails: "email-sync-svc",
}

const SOURCE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"])

type HostKind = "product" | "console"

type ResolvedRemote = {
  name: string
  dir: string
  packageName: string
  host: HostKind
  hostPackage: string
}

function usage(message?: string): never {
  if (message) console.error(`Error: ${message}\n`)
  console.error(`Usage: pnpm dev:remote <remote> [--dry-run] [--extra <filter>...]

Starts the named remote plus:
  • shell (product) or control-panel (console) for auth chrome
  • gateway, platform-auth, platform-feature-flags
  • peer service (<name>-svc) when it exists
  • any other services the remote calls via /api/v1/*

Examples:
  pnpm dev:remote quotes-mfe
  pnpm dev:remote quotes
  pnpm dev:remote admin-mfe
  pnpm dev:remote quotes-mfe --dry-run
  pnpm dev:remote quotes-mfe --extra @workspace/email-sync-svc

Available remotes:
${listRemoteNames()
  .map((n) => `  ${n}`)
  .join("\n")}`)
  process.exit(message ? 1 : 0)
}

function listDirs(abs: string): string[] {
  if (!existsSync(abs)) return []
  return readdirSync(abs).filter((name) => {
    try {
      return statSync(join(abs, name)).isDirectory()
    } catch {
      return false
    }
  })
}

function listRemoteNames(): string[] {
  const product = listDirs(join(ROOT, "product")).filter(
    (n) => n.endsWith("-mfe") || n === "companion-ui"
  )
  const consoleRemotes = listDirs(join(ROOT, "console")).filter((n) =>
    n.endsWith("-mfe")
  )
  return [...product, ...consoleRemotes].sort()
}

function readPackageName(dir: string): string {
  const pkgPath = join(dir, "package.json")
  if (!existsSync(pkgPath)) {
    throw new Error(`Missing package.json in ${relative(ROOT, dir)}`)
  }
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { name?: string }
  if (!pkg.name) {
    throw new Error(`package.json in ${relative(ROOT, dir)} has no name`)
  }
  return pkg.name
}

function servicePackageName(serviceDirName: string): string {
  const dir = join(ROOT, "services", serviceDirName)
  if (!existsSync(join(dir, "package.json"))) {
    return `@workspace/${serviceDirName}`
  }
  return readPackageName(dir)
}

function listServiceDirNames(): Set<string> {
  return new Set(
    listDirs(join(ROOT, "services")).filter((n) => n.endsWith("-svc"))
  )
}

function normalizeRemoteArg(raw: string): string {
  const trimmed = raw.replace(/\/+$/, "")
  const base = trimmed.includes("/")
    ? trimmed.split("/").filter(Boolean).at(-1)!
    : trimmed
  if (base.endsWith("-mfe") || base === "companion-ui" || base === "shell") {
    return base
  }
  return `${base}-mfe`
}

function resolveRemote(raw: string): ResolvedRemote {
  const name = normalizeRemoteArg(raw)
  const productDir = join(ROOT, "product", name)
  const consoleDir = join(ROOT, "console", name)

  if (existsSync(join(productDir, "package.json"))) {
    return {
      name,
      dir: productDir,
      packageName: readPackageName(productDir),
      host: "product",
      hostPackage: "shell",
    }
  }
  if (existsSync(join(consoleDir, "package.json"))) {
    return {
      name,
      dir: consoleDir,
      packageName: readPackageName(consoleDir),
      host: "console",
      hostPackage: "control-panel",
    }
  }

  usage(
    `Unknown remote "${raw}". Expected a package under product/ or console/.`
  )
}

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir)) {
    if (
      entry === "node_modules" ||
      entry === "dist" ||
      entry === ".turbo" ||
      entry === "routeTree.gen.ts"
    ) {
      continue
    }
    const abs = join(dir, entry)
    let st
    try {
      st = statSync(abs)
    } catch {
      continue
    }
    if (st.isDirectory()) {
      walkSourceFiles(abs, out)
      continue
    }
    const dot = entry.lastIndexOf(".")
    if (dot === -1) continue
    if (SOURCE_EXT.has(entry.slice(dot))) out.push(abs)
  }
  return out
}

function serviceFromApiSegment(
  segment: string,
  services: Set<string>
): string | null {
  if (segment in API_SEGMENT_TO_SERVICE) {
    return API_SEGMENT_TO_SERVICE[segment] ?? null
  }
  const candidate = `${segment}-svc`
  return services.has(candidate) ? candidate : null
}

/** Peer domain service: quotes-mfe → quotes-svc when that package exists. */
function peerServiceName(remoteName: string, services: Set<string>): string | null {
  if (!remoteName.endsWith("-mfe")) return null
  const peer = `${remoteName.slice(0, -"-mfe".length)}-svc`
  return services.has(peer) ? peer : null
}

function discoverConsumedServices(remoteDir: string): string[] {
  const services = listServiceDirNames()
  const found = new Set<string>()

  const apiPathRe = /\/api\/v1\/([a-z][a-z0-9-]*)/g

  for (const file of walkSourceFiles(join(remoteDir, "src"))) {
    const text = readFileSync(file, "utf8")
    for (const match of text.matchAll(apiPathRe)) {
      const segment = match[1]
      if (!segment) continue
      const svc = serviceFromApiSegment(segment, services)
      if (svc) found.add(svc)
    }
  }

  return [...found].sort()
}

function parseArgs(argv: string[]) {
  const positional: string[] = []
  const extra: string[] = []
  let dryRun = false

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === "--help" || arg === "-h") usage()
    if (arg === "--dry-run") {
      dryRun = true
      continue
    }
    if (arg === "--extra") {
      const value = argv[++i]
      if (!value) usage("--extra requires a turbo filter value")
      extra.push(value)
      continue
    }
    if (arg.startsWith("--extra=")) {
      extra.push(arg.slice("--extra=".length))
      continue
    }
    if (arg.startsWith("-")) {
      usage(`Unknown flag: ${arg}`)
    }
    positional.push(arg)
  }

  if (positional.length !== 1) {
    usage(positional.length === 0 ? "Missing remote name" : "Too many arguments")
  }

  return { remoteArg: positional[0]!, dryRun, extra }
}

function buildFilters(remote: ResolvedRemote, extra: string[]): string[] {
  const services = listServiceDirNames()
  const serviceDirs = new Set<string>()

  const peer = peerServiceName(remote.name, services)
  if (peer) serviceDirs.add(peer)

  for (const dirName of discoverConsumedServices(remote.dir)) {
    serviceDirs.add(dirName)
  }

  const filters = new Set<string>([
    remote.hostPackage,
    remote.packageName,
    ...PLATFORM_FILTERS,
    ...[...serviceDirs].map(servicePackageName),
    ...extra,
  ])

  return [...filters]
}

function main() {
  const { remoteArg, dryRun, extra } = parseArgs(process.argv.slice(2))
  const remote = resolveRemote(remoteArg)
  const filters = buildFilters(remote, extra)

  const turboArgs = ["dev", ...filters.map((f) => `--filter=${f}`)]

  console.log(`[dev:remote] ${remote.packageName} (${remote.host} host)`)
  console.log(`[dev:remote] filters:`)
  for (const f of filters) console.log(`  • ${f}`)

  if (dryRun) {
    console.log(`\n[dev:remote] dry-run: turbo ${turboArgs.join(" ")}`)
    return
  }

  const child = spawn("turbo", turboArgs, {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  })

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal)
      return
    }
    process.exit(code ?? 1)
  })
}

main()
