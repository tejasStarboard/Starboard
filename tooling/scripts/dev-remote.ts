#!/usr/bin/env npx tsx
/**
 * Start one or more federated remotes with the shell/auth stack and the
 * domain services those remotes actually call.
 *
 * Usage:
 *   pnpm dev:remote quotes-mfe
 *   pnpm dev:remote quotes-mfe bookings-mfe templates-mfe
 *   pnpm dev:remote starboard/quotes-mfe
 *   pnpm dev:remote quotes
 *   pnpm dev:remote quotes-mfe --dry-run
 *   pnpm dev:remote quotes-mfe bookings-mfe --extra @workspace/email-sync-svc
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "../..")
const DEFAULT_PROJECT = "starboard"

const PLATFORM_FILTERS = [
  "@workspace/gateway",
  "@workspace/platform-auth",
  "@workspace/platform-feature-flags",
] as const

/** Gateway `/api/v1/<segment>` → service dir when the names differ. */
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
  project: string | null
}

function usage(message?: string): never {
  if (message) console.error(`Error: ${message}\n`)
  console.error(`Usage: pnpm dev:remote <remote> [remote...] [--dry-run] [--extra <filter>...]

Starts the named remotes plus:
  • shell (product) or control-panel (console) for auth chrome
  • gateway, platform-auth, platform-feature-flags
  • peer service (<name>-svc) when it exists
  • any other services the remotes call via /api/v1/*

Examples:
  pnpm dev:remote quotes-mfe
  pnpm dev:remote quotes-mfe bookings-mfe templates-mfe
  pnpm dev:remote starboard/quotes-mfe
  pnpm dev:remote quotes
  pnpm dev:remote admin-mfe
  pnpm dev:remote quotes-mfe --dry-run
  pnpm dev:remote quotes-mfe bookings-mfe --extra @workspace/email-sync-svc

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

function listProjects(): string[] {
  return listDirs(join(ROOT, "projects")).sort()
}

function isProductRemote(name: string) {
  return name.endsWith("-mfe") || name === "companion-ui"
}

function listRemoteNames(): string[] {
  const names: string[] = []
  for (const project of listProjects()) {
    for (const remote of listDirs(join(ROOT, "projects", project, "product"))) {
      if (!isProductRemote(remote)) continue
      names.push(`${project}/${remote}`)
      if (project === DEFAULT_PROJECT) names.push(remote)
    }
  }
  for (const remote of listDirs(join(ROOT, "console"))) {
    if (remote.endsWith("-mfe")) names.push(remote)
  }
  return [...new Set(names)].sort()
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

function servicePackageName(project: string, serviceDirName: string): string {
  const dir = join(ROOT, "projects", project, "services", serviceDirName)
  if (!existsSync(join(dir, "package.json"))) {
    return project === DEFAULT_PROJECT
      ? `@workspace/${serviceDirName}`
      : `@${project}/${serviceDirName}`
  }
  return readPackageName(dir)
}

function listServiceDirNames(project: string): Set<string> {
  return new Set(
    listDirs(join(ROOT, "projects", project, "services")).filter((n) =>
      n.endsWith("-svc")
    )
  )
}

function parseRemoteArg(raw: string): { project: string | null; name: string } {
  const trimmed = raw.replace(/\/+$/, "")
  const parts = trimmed.split("/").filter(Boolean)
  if (parts.length === 2) {
    return { project: parts[0]!, name: normalizeRemoteName(parts[1]!) }
  }
  const base = parts.at(-1) ?? trimmed
  return { project: null, name: normalizeRemoteName(base) }
}

function normalizeRemoteName(base: string): string {
  if (base.endsWith("-mfe") || base === "companion-ui" || base === "shell") {
    return base
  }
  return `${base}-mfe`
}

function resolveProductRemote(
  project: string,
  name: string
): ResolvedRemote | null {
  const productDir = join(ROOT, "projects", project, "product", name)
  if (!existsSync(join(productDir, "package.json"))) return null
  const hostDir = join(ROOT, "projects", project, "product", "shell")
  return {
    name,
    dir: productDir,
    packageName: readPackageName(productDir),
    host: "product",
    hostPackage: existsSync(join(hostDir, "package.json"))
      ? readPackageName(hostDir)
      : "shell",
    project,
  }
}

function resolveRemote(raw: string): ResolvedRemote {
  const { project, name } = parseRemoteArg(raw)
  const consoleDir = join(ROOT, "console", name)

  if (project) {
    const resolved = resolveProductRemote(project, name)
    if (resolved) return resolved
    usage(
      `Unknown remote "${raw}". Expected projects/${project}/product/${name}.`
    )
  }

  const starboard = resolveProductRemote(DEFAULT_PROJECT, name)
  if (starboard) return starboard

  const matches = listProjects()
    .filter((candidate) => candidate !== DEFAULT_PROJECT)
    .map((candidate) => resolveProductRemote(candidate, name))
    .filter((value): value is ResolvedRemote => value !== null)
  if (matches.length === 1) return matches[0]!
  if (matches.length > 1) {
    usage(
      `Remote "${name}" exists in multiple projects. Pass <project>/${name}.`
    )
  }

  if (existsSync(join(consoleDir, "package.json"))) {
    return {
      name,
      dir: consoleDir,
      packageName: readPackageName(consoleDir),
      host: "console",
      hostPackage: "control-panel",
      project: null,
    }
  }

  usage(
    `Unknown remote "${raw}". Expected a package under projects/<project>/product/ or console/.`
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
function peerServiceName(
  remoteName: string,
  services: Set<string>
): string | null {
  if (!remoteName.endsWith("-mfe")) return null
  const peer = `${remoteName.slice(0, -"-mfe".length)}-svc`
  return services.has(peer) ? peer : null
}

function discoverConsumedServices(
  project: string,
  remoteDir: string
): string[] {
  const services = listServiceDirNames(project)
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

  if (positional.length === 0) {
    usage("Missing remote name")
  }

  return { remoteArgs: positional, dryRun, extra }
}

function resolveRemotes(raws: string[]): ResolvedRemote[] {
  const remotes: ResolvedRemote[] = []
  const seen = new Set<string>()

  for (const raw of raws) {
    const remote = resolveRemote(raw)
    if (seen.has(remote.packageName)) continue
    seen.add(remote.packageName)
    remotes.push(remote)
  }

  const projects = [
    ...new Set(
      remotes
        .map((remote) => remote.project)
        .filter((project): project is string => project !== null)
    ),
  ]
  if (projects.length > 1) {
    usage(
      `Cannot start remotes from multiple products (${projects.join(", ")}). They share gateway :5200.`
    )
  }

  return remotes
}

function filtersForRemote(remote: ResolvedRemote): string[] {
  const project = remote.project ?? DEFAULT_PROJECT
  const services = listServiceDirNames(project)
  const serviceDirs = new Set<string>()

  if (remote.host === "product") {
    const peer = peerServiceName(remote.name, services)
    if (peer) serviceDirs.add(peer)

    for (const dirName of discoverConsumedServices(project, remote.dir)) {
      serviceDirs.add(dirName)
    }
  }

  return [
    remote.hostPackage,
    remote.packageName,
    ...PLATFORM_FILTERS,
    ...[...serviceDirs].map((dirName) => servicePackageName(project, dirName)),
  ]
}

function buildFilters(remotes: ResolvedRemote[], extra: string[]): string[] {
  const filters = new Set<string>()
  for (const remote of remotes) {
    for (const filter of filtersForRemote(remote)) {
      filters.add(filter)
    }
  }
  for (const filter of extra) filters.add(filter)
  return [...filters]
}

function hostLabel(remote: ResolvedRemote): string {
  return remote.project ? `${remote.project} ${remote.host}` : remote.host
}

function main() {
  const { remoteArgs, dryRun, extra } = parseArgs(process.argv.slice(2))
  const remotes = resolveRemotes(remoteArgs)
  const filters = buildFilters(remotes, extra)

  const turboArgs = [
    "dev",
    "--concurrency=50",
    ...filters.map((f) => `--filter=${f}`),
  ]

  const labels = remotes.map(
    (remote) => `${remote.packageName} (${hostLabel(remote)} host)`
  )
  console.log(`[dev:remote] ${labels.join(", ")}`)
  console.log(`[dev:remote] filters:`)
  for (const f of filters) console.log(`  ${f}`)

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
