import {
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"

import { listChildDirs, rmDirIfExists } from "./lib/fs"
import { TEMPLATE_PORTS, writePorts } from "./lib/ports"
import {
  domainRoot,
  listProjects,
  productHost,
  productRoot,
  serviceRoot,
  workerRoot,
} from "./lib/projects"

function resetProjectPackages(root: string, project: string) {
  for (const name of listChildDirs(join(root, productRoot(project)))) {
    if (name === "shell") continue
    rmDirIfExists(join(root, productRoot(project), name))
  }

  for (const name of listChildDirs(join(root, serviceRoot(project)))) {
    rmDirIfExists(join(root, serviceRoot(project), name))
  }

  for (const name of listChildDirs(join(root, workerRoot(project)))) {
    rmDirIfExists(join(root, workerRoot(project), name))
  }
  mkdirSync(join(root, workerRoot(project)), { recursive: true })
  writeFileSync(join(root, workerRoot(project), ".gitkeep"), "")

  for (const name of listChildDirs(join(root, domainRoot(project)))) {
    rmDirIfExists(join(root, domainRoot(project), name))
  }
}

function resetProjectShell(root: string, project: string) {
  const host = productHost(project)
  if (!listChildDirs(join(root, host)).length) return

  writeFileSync(
    join(root, `${host}/src/remotes.manifest.ts`),
    `export type RemoteManifestEntry = {
  name: string
  basepath: string
  varName: \`VITE_REMOTE_\${string}_URL\`
  /**
   * When true, shell \`/\` redirects to this remote's \`basepath\`.
   * Set on exactly one remote.
   */
  defaultEntry?: boolean
}

/**
 * Source of truth for federated remotes under this project's product/ (siblings of shell/).
 * \`pnpm gen:remote\` (turbo gen remote) appends entries here.
 */
export const remotes = [
  // <turbo-gen:remotes>
] as const satisfies readonly RemoteManifestEntry[]

export type RemoteName = (typeof remotes)[number]["name"]

/** Remote that owns the shell entry redirect from \`/\`. Null when none registered. */
export function getDefaultEntryRemote(): (typeof remotes)[number] | null {
  const marked = remotes.filter(
    (
      remote
    ): remote is Extract<(typeof remotes)[number], { defaultEntry: true }> =>
      "defaultEntry" in remote && remote.defaultEntry === true
  )
  if (marked.length > 1) {
    console.warn(
      \`[shell] multiple remotes set defaultEntry; using \${marked[0]!.name}\`
    )
  }
  return marked[0] ?? remotes[0] ?? null
}
`
  )

  // --- shell load-remote ---
  writeFileSync(
    join(root, `${host}/src/lib/load-remote.ts`),
    `import type { AnyRoute } from "@tanstack/react-router"

import type { RemoteName } from "../remotes.manifest"

type ContributionsModule = {
  register: () => void
}

type RouteTreeModule = {
  routeTree: AnyRoute
}

const contributionLoaders: Record<
  RemoteName,
  () => Promise<ContributionsModule>
> = {
  // <turbo-gen:contribution-loaders>
}

const routeTreeLoaders: Record<RemoteName, () => Promise<RouteTreeModule>> = {
  // <turbo-gen:route-tree-loaders>
}

export async function loadRemoteContributions(name: RemoteName) {
  const mod = await contributionLoaders[name]()
  mod.register()
}

export function loadRemoteRouteTree(name: RemoteName) {
  return routeTreeLoaders[name]()
}
`
  )

  // --- shell fallback nav ---
  writeFileSync(
    join(root, `${host}/src/lib/fallback-nav.ts`),
    `import { CubeIcon } from "@phosphor-icons/react"
import type { ActivityBarItem } from "@workspace/shell-kit"

/**
 * Host-owned activity bar entries so every remote stays visible even when its
 * contribution module cannot load.
 */
export const fallbackActivityBar: ActivityBarItem[] = [
  // <turbo-gen:fallback-nav>
]

/** Default icon for remotes added by \`pnpm gen:remote\`. */
export const generatedRemoteIcon = CubeIcon
`
  )

  // --- shell remotes.d.ts ---
  writeFileSync(
    join(root, `${host}/src/remotes.d.ts`),
    `// Remote module declarations appended by pnpm gen:remote
`
  )

  // --- shell .env.example ---
  writeFileSync(
    join(root, `${host}/.env.example`),
    `VITE_GATEWAY_URL=http://localhost:5200
# Same-origin via Vite proxy (preferred for cookies)
VITE_AUTH_URL=/auth
`
  )

  // --- shell vite remotes block ---
  {
    const vitePath = join(root, `${host}/vite.config.ts`)
    let vite = readFileSync(vitePath, "utf8")
    vite = vite.replace(
      /const env = loadEnv\([\s\S]*?\/\/ <turbo-gen:remote-entries>/,
      `const env = loadEnv(mode, process.cwd(), "")
  // <turbo-gen:remote-entries>`
    )
    vite = vite.replace(
      /remotes:\s*\{[\s\S]*?\/\/ <turbo-gen:remote-remotes>\s*\}/,
      `remotes: {
          // <turbo-gen:remote-remotes>
        }`
    )
    writeFileSync(vitePath, vite)
  }

}

export function resetProductSkeleton(root: string): string {
  for (const project of listProjects(root)) {
    resetProjectPackages(root, project)
    resetProjectShell(root, project)
  }

  // --- delete console remotes (keep control-panel + feature-flags-mfe) ---
  for (const name of listChildDirs(join(root, "console"))) {
    if (name === "control-panel" || name === "feature-flags-mfe") continue
    rmDirIfExists(join(root, "console", name))
  }

  // --- gateway service proxies ---
  {
    const proxyPath = join(
      root,
      "platform/gateway/src/controllers/proxy.controller.ts"
    )
    let proxy = readFileSync(proxyPath, "utf8")
    proxy = proxy.replace(
      /(\n\s*this\.mountAuthedService\([\s\S]*?\n\s*\))+(\n\s*\/\/ <turbo-gen:service-proxies>)/,
      "\n\n    $2"
    )
    writeFileSync(proxyPath, proxy)
  }

  writeFileSync(
    join(root, "platform/gateway/.env.example"),
    `GATEWAY_PORT=5200
AUTH_SERVICE_URL=http://localhost:5201
FEATURE_FLAGS_PROVIDER=http
FEATURE_FLAGS_SERVICE_URL=http://localhost:5202
# Domain services (pnpm gen:service appends here)
`
  )

  // --- console control-panel remotes (keep feature-flags-mfe only) ---
  writeFileSync(
    join(root, "console/control-panel/src/remotes.manifest.ts"),
    `export type RemoteManifestEntry = {
  name: string
  basepath: string
  varName: \`VITE_REMOTE_\${string}_URL\`
  defaultEntry?: boolean
}

/** Federated remotes under console/ (siblings of control-panel/). */
export const remotes = [
  {
    name: "feature-flags-mfe",
    basepath: "/feature-flags",
    varName: "VITE_REMOTE_FEATURE_FLAGS_MFE_URL",
    defaultEntry: true,
  },
] as const satisfies readonly RemoteManifestEntry[]

export type RemoteName = (typeof remotes)[number]["name"]

export function getDefaultEntryRemote(): (typeof remotes)[number] {
  const marked = remotes.filter(
    (
      remote
    ): remote is Extract<(typeof remotes)[number], { defaultEntry: true }> =>
      "defaultEntry" in remote && remote.defaultEntry === true
  )
  const entry = marked[0] ?? remotes[0]
  if (!entry) {
    throw new Error("[control-panel] remotes.manifest.ts has no remotes")
  }
  return entry
}
`
  )

  writeFileSync(
    join(root, "console/control-panel/src/lib/load-remote.ts"),
    `import type { AnyRoute } from "@tanstack/react-router"

import type { RemoteName } from "../remotes.manifest"

type ContributionsModule = {
  register: () => void
}

type RouteTreeModule = {
  routeTree: AnyRoute
}

const contributionLoaders: Record<
  RemoteName,
  () => Promise<ContributionsModule>
> = {
  "feature-flags-mfe": () => import("feature-flags-mfe/contributions"),
}

const routeTreeLoaders: Record<RemoteName, () => Promise<RouteTreeModule>> = {
  "feature-flags-mfe": () => import("feature-flags-mfe/routeTree"),
}

export async function loadRemoteContributions(name: RemoteName) {
  const mod = await contributionLoaders[name]()
  mod.register()
}

export function loadRemoteRouteTree(name: RemoteName) {
  return routeTreeLoaders[name]()
}
`
  )

  writeFileSync(
    join(root, "console/control-panel/src/remotes.d.ts"),
    `declare module "feature-flags-mfe/App" {
  import type { ComponentType } from "react"
  const App: ComponentType
  export default App
}

declare module "feature-flags-mfe/routeTree" {
  import type { AnyRoute } from "@tanstack/react-router"
  export const routeTree: AnyRoute
}

declare module "feature-flags-mfe/contributions" {
  export function register(): void
}
`
  )

  writeFileSync(
    join(root, "console/control-panel/.env.example"),
    `VITE_GATEWAY_URL=http://localhost:5200
VITE_AUTH_URL=/auth
VITE_REMOTE_FEATURE_FLAGS_MFE_URL=http://localhost:5109/remoteEntry.js
`
  )

  {
    const vitePath = join(root, "console/control-panel/vite.config.ts")
    let vite = readFileSync(vitePath, "utf8")
    vite = vite.replace(
      /const featureFlagsMfeEntry =[\s\S]*?return \{/,
      `const featureFlagsMfeEntry =
    env.VITE_REMOTE_FEATURE_FLAGS_MFE_URL ?? remoteEntryUrl(5109)

  return {`
    )
    vite = vite.replace(
      /remotes:\s*\{[\s\S]*?\},\s*shared:/,
      `remotes: {
          "feature-flags-mfe": {
            type: "module",
            name: "feature-flags-mfe",
            entry: featureFlagsMfeEntry,
          },
        },
        shared:`
    )
    writeFileSync(vitePath, vite)
  }

  {
    const consoleRoutes = join(root, "console/control-panel/src/routes/_console")
    for (const name of listChildDirs(consoleRoutes)) {
      if (name === "feature-flags") continue
      // keep index/route files as files not dirs — listChildDirs only dirs
      rmDirIfExists(join(consoleRoutes, name))
    }
  }

  writePorts(root, { ...TEMPLATE_PORTS })

  return "Removed project packages; restored template skeleton (project shells, console hosts, empty workers/)"
}

export function clearOtherDefaultEntries(root: string, project: string) {
  const path = join(root, `${productHost(project)}/src/remotes.manifest.ts`)
  const source = readFileSync(path, "utf8")
  const next = source.replace(/\n\s*defaultEntry:\s*true,?/g, "")
  if (next !== source) {
    writeFileSync(path, next)
  }
}
