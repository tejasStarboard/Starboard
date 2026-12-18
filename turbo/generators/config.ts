import { execSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"

import type { PlopTypes } from "@turbo/gen"

type PortsFile = Record<string, number>

const RESERVED = new Set([
  "shell",
  "web",
  "api",
  "gateway",
  "auth",
  "feature-flags",
  "platform",
  "modules",
  "internals",
  "product",
  "console",
  "control-panel",
  "remotes",
  "services",
  "workers",
  "worker",
])

const PRODUCT_HOST = "product/shell"
const PRODUCT_REMOTE_ROOT = "product"
const WORKER_ROOT = "workers"

const REMOTE_SUFFIX = "-mfe"
const SERVICE_SUFFIX = "-svc"

const TEMPLATE_PORTS: PortsFile = {
  shell: 5100,
  gateway: 5200,
  auth: 5201,
  "feature-flags": 5202,
  "control-panel": 5108,
  "feature-flags-mfe": 5109,
}

function readPorts(root: string): PortsFile {
  const path = join(root, "tooling/dev-ports.json")
  return JSON.parse(readFileSync(path, "utf8")) as PortsFile
}

function writePorts(root: string, ports: PortsFile) {
  writeFileSync(
    join(root, "tooling/dev-ports.json"),
    `${JSON.stringify(ports, null, 2)}\n`
  )
}

function nextPort(ports: PortsFile, start: number) {
  const used = Object.values(ports)
  let candidate = start
  while (used.includes(candidate)) candidate += 1
  return candidate
}

function toEnvName(name: string) {
  return name.replace(/-/g, "_").toUpperCase()
}

function titleCase(name: string) {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function pascalCase(name: string) {
  return titleCase(name).replace(/\s/g, "")
}

/** kebab-case → camelCase for JS identifiers (`rate-management-mfe` → `rateManagementMfe`). */
function camelCase(name: string) {
  const pascal = pascalCase(name)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

function stripSuffix(name: string, suffix: string) {
  return name.endsWith(suffix) ? name.slice(0, -suffix.length) : name
}

function validateKebabName(
  value: string,
  root: string,
  kind: "remote" | "service" | "worker"
) {
  if (!/^[a-z][a-z0-9-]*$/.test(value)) {
    return "Use kebab-case starting with a letter"
  }
  if (kind === "worker") {
    if (RESERVED.has(value)) {
      return "Reserved name"
    }
    if (existsSync(join(root, WORKER_ROOT, value))) {
      return `${WORKER_ROOT}/${value} already exists`
    }
    return true
  }
  const suffix = kind === "remote" ? REMOTE_SUFFIX : SERVICE_SUFFIX
  if (!value.endsWith(suffix)) {
    return kind === "remote"
      ? `Remote names must end with ${REMOTE_SUFFIX} (e.g. quotes${REMOTE_SUFFIX})`
      : `Service names must end with ${SERVICE_SUFFIX} (e.g. quotes${SERVICE_SUFFIX})`
  }
  if (value === suffix.slice(1) || value === suffix) {
    return `Provide a name before ${suffix}`
  }
  if (RESERVED.has(value) || RESERVED.has(stripSuffix(value, suffix))) {
    return "Reserved name"
  }
  const folder = kind === "remote" ? PRODUCT_REMOTE_ROOT : "services"
  if (existsSync(join(root, folder, value))) {
    return `${folder}/${value} already exists`
  }
  return true
}

function rmDirIfExists(path: string) {
  if (existsSync(path)) {
    rmSync(path, { recursive: true, force: true })
  }
}

function listChildDirs(path: string): string[] {
  if (!existsSync(path)) return []
  return readdirSync(path, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
}

function resetProductSkeleton(root: string): string {
  // --- delete product packages (keep shell) ---
  for (const name of listChildDirs(join(root, "product"))) {
    if (name === "shell") continue
    rmDirIfExists(join(root, "product", name))
  }

  // --- delete services (keep README) ---
  for (const name of listChildDirs(join(root, "services"))) {
    rmDirIfExists(join(root, "services", name))
  }

  // --- delete worker packages; restore .gitkeep ---
  for (const name of listChildDirs(join(root, WORKER_ROOT))) {
    rmDirIfExists(join(root, WORKER_ROOT, name))
  }
  mkdirSync(join(root, WORKER_ROOT), { recursive: true })
  writeFileSync(join(root, WORKER_ROOT, ".gitkeep"), "")

  // --- delete console remotes (keep control-panel + feature-flags-mfe) ---
  for (const name of listChildDirs(join(root, "console"))) {
    if (name === "control-panel" || name === "feature-flags-mfe") continue
    rmDirIfExists(join(root, "console", name))
  }

  // --- shell remotes.manifest ---
  writeFileSync(
    join(root, `${PRODUCT_HOST}/src/remotes.manifest.ts`),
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
 * Source of truth for federated remotes under product/ (siblings of shell/).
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
    join(root, `${PRODUCT_HOST}/src/lib/load-remote.ts`),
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

  // --- shell remotes.d.ts ---
  writeFileSync(
    join(root, `${PRODUCT_HOST}/src/remotes.d.ts`),
    `// Remote module declarations appended by pnpm gen:remote
`
  )

  // --- shell .env.example ---
  writeFileSync(
    join(root, `${PRODUCT_HOST}/.env.example`),
    `VITE_GATEWAY_URL=http://localhost:5200
# Same-origin via Vite proxy (preferred for cookies)
VITE_AUTH_URL=/auth
`
  )

  // --- shell vite remotes block ---
  {
    const vitePath = join(root, `${PRODUCT_HOST}/vite.config.ts`)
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

  // --- remove shell remote route folders (keep route.tsx + index.tsx) ---
  {
    const appRoutes = join(root, `${PRODUCT_HOST}/src/routes/_app`)
    for (const name of listChildDirs(appRoutes)) {
      rmDirIfExists(join(appRoutes, name))
    }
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

  return "Removed product packages; restored template skeleton (shell, console hosts, empty workers/)"
}

function clearOtherDefaultEntries(root: string) {
  const path = join(root, `${PRODUCT_HOST}/src/remotes.manifest.ts`)
  const source = readFileSync(path, "utf8")
  const next = source.replace(/\n\s*defaultEntry:\s*true,?/g, "")
  if (next !== source) {
    writeFileSync(path, next)
  }
}

function runPnpmInstall(root: string, message: string) {
  try {
    execSync("pnpm install", { cwd: root, stdio: "inherit" })
  } catch {
    return "pnpm install failed — run it manually"
  }
  return message
}

export default function generator(plop: PlopTypes.NodePlopAPI) {
  const root = plop.getDestBasePath()

  plop.setGenerator("remote", {
    description:
      "Scaffold a Vite Module Federation remote under product/ and wire product/shell",
    prompts: [
      {
        type: "input",
        name: "name",
        message: `Remote name (kebab-case, must end with ${REMOTE_SUFFIX}) → product/<name>`,
        validate(value: string) {
          return validateKebabName(value, root, "remote")
        },
      },
      {
        type: "input",
        name: "basepath",
        message: "Shell base path",
        default: (answers: { name: string }) =>
          `/${stripSuffix(answers.name, REMOTE_SUFFIX)}`,
        validate(value: string) {
          if (!value.startsWith("/") || value.endsWith("/")) {
            return "Base path must start with / and have no trailing slash"
          }
          return true
        },
      },
      {
        type: "input",
        name: "navLabel",
        message: "Activity bar label",
        default: (answers: { name: string }) =>
          titleCase(stripSuffix(answers.name, REMOTE_SUFFIX)),
      },
      {
        type: "list",
        name: "placement",
        message: "Activity bar placement",
        choices: [
          { name: "primary (top)", value: "primary" },
          { name: "secondary (bottom)", value: "secondary" },
        ],
        default: "primary",
      },
      {
        type: "confirm",
        name: "defaultEntry",
        message:
          "Make this the default entry remote? (shell / redirects here; clears other defaultEntry flags)",
        default: false,
      },
    ],
    actions(answers) {
      if (!answers) return []
      const name = String(answers.name)
      const basepath = String(answers.basepath)
      const navLabel = String(answers.navLabel)
      const placement = String(answers.placement ?? "primary")
      const defaultEntry =
        answers.defaultEntry === true || answers.defaultEntry === "true"
      const ports = readPorts(root)
      const port = nextPort(ports, 5101)
      const envName = toEnvName(name)
      const varName = `VITE_REMOTE_${envName}_URL`

      ports[name] = port
      writePorts(root, ports)

      const routeDir = basepath.replace(/^\//, "")
      const data = {
        name,
        basepath,
        routeDir,
        navLabel,
        port,
        varName,
        envName,
        Name: pascalCase(name),
        camelName: camelCase(name),
        placementLine:
          placement === "secondary" ? 'placement: "secondary",' : "",
      }

      const actions: PlopTypes.ActionType[] = []

      if (defaultEntry) {
        actions.push(() => {
          clearOtherDefaultEntries(root)
          return "Cleared defaultEntry on existing remotes"
        })
      }

      actions.push(
        {
          type: "addMany",
          destination: `${PRODUCT_REMOTE_ROOT}/{{name}}`,
          templateFiles: "templates/remote/**",
          base: "templates/remote",
          data,
        },
        {
          type: "addMany",
          destination: `${PRODUCT_HOST}/src/routes/_app/{{routeDir}}`,
          templateFiles: "templates/shell-remote-route/**",
          base: "templates/shell-remote-route",
          data,
        },
        {
          type: "modify",
          path: `${PRODUCT_HOST}/src/remotes.manifest.ts`,
          pattern: /(\/\/ <turbo-gen:remotes>)/,
          template: defaultEntry
            ? `{
    name: "{{name}}",
    basepath: "{{basepath}}",
    varName: "{{varName}}",
    defaultEntry: true,
  },
  $1`
            : `{
    name: "{{name}}",
    basepath: "{{basepath}}",
    varName: "{{varName}}",
  },
  $1`,
          data,
        },
        {
          type: "append",
          path: `${PRODUCT_HOST}/.env.example`,
          template: `{{varName}}=http://localhost:{{port}}/remoteEntry.js\n`,
          data,
        },
        {
          type: "modify",
          path: `${PRODUCT_HOST}/vite.config.ts`,
          pattern: /(\/\/ <turbo-gen:remote-entries>)/,
          template: `const {{camelName}}Entry =
    env.{{varName}} ?? remoteEntryUrl({{port}})
  $1`,
          data,
        },
        {
          type: "modify",
          path: `${PRODUCT_HOST}/vite.config.ts`,
          pattern: /(\/\/ <turbo-gen:remote-remotes>)/,
          template: `"{{name}}": {
            type: "module",
            name: "{{name}}",
            entry: {{camelName}}Entry,
          },
          $1`,
          data,
        },
        {
          type: "append",
          path: `${PRODUCT_HOST}/src/remotes.d.ts`,
          template: `
declare module "{{name}}/App" {
  import type { ComponentType } from "react"
  const App: ComponentType
  export default App
}

declare module "{{name}}/routeTree" {
  import type { AnyRoute } from "@tanstack/react-router"
  export const routeTree: AnyRoute
}

declare module "{{name}}/contributions" {
  export function register(): void
}
`,
          data,
        },
        {
          type: "modify",
          path: `${PRODUCT_HOST}/src/lib/load-remote.ts`,
          pattern: /(\/\/ <turbo-gen:contribution-loaders>)/,
          template: `"{{name}}": () => import("{{name}}/contributions"),
  $1`,
          data,
        },
        {
          type: "modify",
          path: `${PRODUCT_HOST}/src/lib/load-remote.ts`,
          pattern: /(\/\/ <turbo-gen:route-tree-loaders>)/,
          template: `"{{name}}": () => import("{{name}}/routeTree"),
  $1`,
          data,
        },
        () =>
          runPnpmInstall(
            root,
            `Created product/${name} on :${port} (placement=${placement}${defaultEntry ? ", defaultEntry" : ""}). Run: pnpm dev:web`
          )
      )

      return actions
    },
  })

  plop.setGenerator("service", {
    description:
      "Scaffold a domain API under services/ (Bun/Hono or Python/FastAPI; optional gateway proxy)",
    prompts: [
      {
        type: "input",
        name: "name",
        message: `Service name (kebab-case, must end with ${SERVICE_SUFFIX}) → services/<name>`,
        validate(value: string) {
          return validateKebabName(value, root, "service")
        },
      },
      {
        type: "list",
        name: "language",
        message: "Runtime language",
        choices: [
          { name: "Bun + Hono (TypeScript)", value: "bun" },
          { name: "Python + FastAPI", value: "python" },
        ],
        default: "bun",
      },
      {
        type: "confirm",
        name: "proxyFromGateway",
        message: "Proxy this service from platform/gateway under /api/v1?",
        default: true,
      },
      {
        type: "input",
        name: "mountPath",
        message:
          "Gateway mount path (pattern: /api/v1/<short-name>, e.g. /api/v1/quotes)",
        default: (answers: { name: string }) =>
          `/api/v1/${stripSuffix(answers.name, SERVICE_SUFFIX)}`,
        when(answers: { proxyFromGateway?: boolean | string }) {
          return (
            answers.proxyFromGateway === true ||
            answers.proxyFromGateway === "true"
          )
        },
        validate(value: string) {
          if (!value.startsWith("/") || value.endsWith("/")) {
            return "Mount path must start with / and have no trailing slash"
          }
          if (!value.startsWith("/api/v1/")) {
            return "Use the /api/v1/<service-name> pattern (e.g. /api/v1/quotes)"
          }
          if (value === "/api/v1" || value === "/api/v1/") {
            return "Include the service segment after /api/v1 (e.g. /api/v1/quotes)"
          }
          return true
        },
      },
    ],
    actions(answers) {
      if (!answers) return []
      const name = String(answers.name)
      const language =
        String(answers.language ?? "bun") === "python" ? "python" : "bun"
      const proxyFromGateway =
        answers.proxyFromGateway === true ||
        answers.proxyFromGateway === "true"
      const shortName = stripSuffix(name, SERVICE_SUFFIX)
      const mountPath = String(
        answers.mountPath ?? `/api/v1/${shortName}`
      )
      const ports = readPorts(root)
      const port = nextPort(ports, 5300)
      const envName = toEnvName(name)
      const urlVar = `${envName}_SERVICE_URL`
      const Name = pascalCase(name)

      ports[name] = port
      writePorts(root, ports)

      const data = {
        name,
        Name,
        port,
        envName,
        urlVar,
        mountPath,
        packageName: `@workspace/${name}`,
        language,
      }

      const templateRoot =
        language === "python" ? "templates/service-python" : "templates/service"
      const dockerfile =
        language === "python"
          ? "templates/service-python.Dockerfile.hbs"
          : "templates/service.Dockerfile.hbs"

      const actions: PlopTypes.ActionType[] = [
        {
          type: "addMany",
          destination: "services/{{name}}",
          templateFiles: `${templateRoot}/**`,
          base: templateRoot,
          data,
        },
        {
          type: "add",
          path: "services/{{name}}/Dockerfile",
          templateFile: dockerfile,
          data,
        },
      ]

      if (language === "python") {
        actions.push({
          type: "add",
          path: "services/{{name}}/.python-version",
          templateFile: "templates/service-python/.python-version.hbs",
          data,
        })
      }

      if (proxyFromGateway) {
        actions.push(
          {
            type: "modify",
            path: "platform/gateway/src/controllers/proxy.controller.ts",
            pattern: /(\/\/ <turbo-gen:service-proxies>)/,
            template: `this.mountAuthedService(
      app,
      "{{mountPath}}",
      process.env.{{urlVar}} ?? "http://localhost:{{port}}"
    )

    $1`,
            data,
          },
          () => {
            const vitePath = join(root, `${PRODUCT_HOST}/vite.config.ts`)
            const source = readFileSync(vitePath, "utf8")
            if (!source.includes('"/api/v1"')) {
              return `${PRODUCT_HOST}/vite.config.ts missing /api/v1 gateway proxy`
            }
            return `Gateway mount ${mountPath} (product shell already proxies /api/v1 → gateway)`
          },
          {
            type: "append",
            path: "platform/gateway/.env.example",
            template: `{{urlVar}}=http://localhost:{{port}}\n`,
            data,
          }
        )
      }

      const langHint =
        language === "python"
          ? " (Python: install uv, then `uv sync` in the package before dev)"
          : ""
      actions.push(() =>
        runPnpmInstall(
          root,
          proxyFromGateway
            ? `Created services/${name} (${language}) on :${port}, proxied at gateway ${mountPath}.${langHint} Run: pnpm --filter @workspace/${name} dev`
            : `Created services/${name} (${language}) on :${port}.${langHint} Run: pnpm --filter @workspace/${name} dev`
        )
      )

      return actions
    },
  })

  plop.setGenerator("worker", {
    description:
      "Scaffold a background worker under workers/ (Bun or Python; health host; no gateway proxy)",
    prompts: [
      {
        type: "input",
        name: "name",
        message: "Worker name (kebab-case) → workers/<name>",
        validate(value: string) {
          return validateKebabName(value, root, "worker")
        },
      },
      {
        type: "list",
        name: "language",
        message: "Runtime language",
        choices: [
          { name: "Bun + Hono (TypeScript)", value: "bun" },
          { name: "Python + FastAPI", value: "python" },
        ],
        default: "bun",
      },
    ],
    actions(answers) {
      if (!answers) return []
      const name = String(answers.name)
      const language =
        String(answers.language ?? "bun") === "python" ? "python" : "bun"
      const ports = readPorts(root)
      const port = nextPort(ports, 5400)
      const envName = toEnvName(name)
      const Name = pascalCase(name)
      const packageName = `@workspace/${name}-worker`

      ports[name] = port
      writePorts(root, ports)

      const data = {
        name,
        Name,
        port,
        envName,
        packageName,
        language,
      }

      const templateRoot =
        language === "python" ? "templates/worker-python" : "templates/worker"
      const dockerfile =
        language === "python"
          ? "templates/worker-python.Dockerfile.hbs"
          : "templates/worker.Dockerfile.hbs"

      const actions: PlopTypes.ActionType[] = [
        {
          type: "addMany",
          destination: `${WORKER_ROOT}/{{name}}`,
          templateFiles: `${templateRoot}/**`,
          base: templateRoot,
          data,
        },
        {
          type: "add",
          path: `${WORKER_ROOT}/{{name}}/Dockerfile`,
          templateFile: dockerfile,
          data,
        },
      ]

      if (language === "python") {
        actions.push({
          type: "add",
          path: `${WORKER_ROOT}/{{name}}/.python-version`,
          templateFile: "templates/worker-python/.python-version.hbs",
          data,
        })
      }

      actions.push(() =>
        runPnpmInstall(
          root,
          language === "python"
            ? `Created workers/${name} (python) on :${port}. Install uv, then \`uv sync\` in workers/${name}. Run: pnpm --filter ${packageName} dev`
            : `Created workers/${name} (bun) on :${port}. Run: pnpm --filter ${packageName} dev`
        )
      )

      return actions
    },
  })

  plop.setGenerator("reset", {
    description:
      "Remove product code and restore the template skeleton (destructive)",
    prompts: [
      {
        type: "input",
        name: "confirm",
        message:
          "Type RESET to delete product remotes/services/workers and keep the template",
        validate(value: string) {
          return value === "RESET" ? true : "Type RESET exactly to continue"
        },
      },
    ],
    actions() {
      return [
        () => resetProductSkeleton(root),
        () =>
          runPnpmInstall(
            root,
            "Template reset complete. Next: pnpm gen:remote / gen:service / gen:worker"
          ),
      ]
    },
  })
}
