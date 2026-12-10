import { execSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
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
  "remotes",
  "services",
])

const REMOTE_SUFFIX = "-mfe"
const SERVICE_SUFFIX = "-svc"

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
  kind: "remote" | "service"
) {
  const suffix = kind === "remote" ? REMOTE_SUFFIX : SERVICE_SUFFIX
  if (!/^[a-z][a-z0-9-]*$/.test(value)) {
    return "Use kebab-case starting with a letter"
  }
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
  const folder = kind === "remote" ? "remotes" : "services"
  if (existsSync(join(root, folder, value))) {
    return `${folder}/${value} already exists`
  }
  return true
}

function clearOtherDefaultEntries(root: string) {
  const path = join(root, "shell/src/remotes.manifest.ts")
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
      "Scaffold a Vite Module Federation remote under remotes/ and wire the shell",
    prompts: [
      {
        type: "input",
        name: "name",
        message: `Remote name (kebab-case, must end with ${REMOTE_SUFFIX}) → remotes/<name>`,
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
          destination: "remotes/{{name}}",
          templateFiles: "templates/remote/**",
          base: "templates/remote",
          data,
        },
        {
          type: "addMany",
          destination: "shell/src/routes/_app/{{routeDir}}",
          templateFiles: "templates/shell-remote-route/**",
          base: "templates/shell-remote-route",
          data,
        },
        {
          type: "modify",
          path: "shell/src/remotes.manifest.ts",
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
          path: "shell/.env.example",
          template: `{{varName}}=http://localhost:{{port}}/remoteEntry.js\n`,
          data,
        },
        {
          type: "modify",
          path: "shell/vite.config.ts",
          pattern: /(\/\/ <turbo-gen:remote-entries>)/,
          template: `const {{camelName}}Entry =
    env.{{varName}} ?? remoteEntryUrl({{port}})
  $1`,
          data,
        },
        {
          type: "modify",
          path: "shell/vite.config.ts",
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
          path: "shell/src/remotes.d.ts",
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
          path: "shell/src/lib/load-remote.ts",
          pattern: /(\/\/ <turbo-gen:contribution-loaders>)/,
          template: `"{{name}}": () => import("{{name}}/contributions"),
  $1`,
          data,
        },
        {
          type: "modify",
          path: "shell/src/lib/load-remote.ts",
          pattern: /(\/\/ <turbo-gen:route-tree-loaders>)/,
          template: `"{{name}}": () => import("{{name}}/routeTree"),
  $1`,
          data,
        },
        () =>
          runPnpmInstall(
            root,
            `Created remotes/${name} on :${port} (placement=${placement}${defaultEntry ? ", defaultEntry" : ""}). Run: pnpm dev:web`
          )
      )

      return actions
    },
  })

  plop.setGenerator("service", {
    description:
      "Scaffold a Bun + Hono domain API under services/ (optional gateway proxy)",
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
      }

      const actions: PlopTypes.ActionType[] = [
        {
          type: "addMany",
          destination: "services/{{name}}",
          templateFiles: "templates/service/**",
          base: "templates/service",
          data,
        },
        {
          type: "add",
          path: "services/{{name}}/Dockerfile",
          templateFile: "templates/service.Dockerfile.hbs",
          data,
        },
      ]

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
            const vitePath = join(root, "shell/vite.config.ts")
            const source = readFileSync(vitePath, "utf8")
            if (!source.includes('"/api/v1"')) {
              return "shell/vite.config.ts missing /api/v1 gateway proxy"
            }
            return `Gateway mount ${mountPath} (shell already proxies /api/v1 → gateway)`
          },
          {
            type: "append",
            path: "platform/gateway/.env.example",
            template: `{{urlVar}}=http://localhost:{{port}}\n`,
            data,
          }
        )
      }

      actions.push(() =>
        runPnpmInstall(
          root,
          proxyFromGateway
            ? `Created services/${name} on :${port}, proxied at gateway ${mountPath}. Run: pnpm --filter @workspace/${name} dev`
            : `Created services/${name} on :${port}. Run: pnpm --filter @workspace/${name} dev`
        )
      )

      return actions
    },
  })
}
