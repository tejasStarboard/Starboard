import { readFileSync } from "node:fs"
import { join } from "node:path"

import type { PlopTypes } from "@turbo/gen"

import { runPnpmInstall } from "./lib/fs"
import {
  pascalCase,
  SERVICE_SUFFIX,
  stripSuffix,
  toEnvName,
  validateKebabName,
} from "./lib/names"
import { nextPort, readPorts, writePorts } from "./lib/ports"
import {
  DEFAULT_PROJECT,
  listProjects,
  portKey,
  productHost,
  serviceRoot,
  workspacePackageName,
} from "./lib/projects"

export function registerServiceGenerator(
  plop: PlopTypes.NodePlopAPI,
  root: string
) {
  plop.setGenerator("service", {
    description:
      "Scaffold a domain API under projects/<project>/services (Bun/Hono or Python/FastAPI; optional gateway proxy)",
    prompts: [
      {
        type: "list",
        name: "project",
        message: "Project",
        choices: listProjects(root).length > 0 ? listProjects(root) : [DEFAULT_PROJECT],
        default: DEFAULT_PROJECT,
      },
      {
        type: "input",
        name: "name",
        message: `Service name (kebab-case, must end with ${SERVICE_SUFFIX}) → projects/<project>/services/<name>`,
        validate(value: string, answers?: { project?: string }) {
          return validateKebabName(
            value,
            root,
            "service",
            answers?.project ?? DEFAULT_PROJECT
          )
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
      const project = String(answers.project ?? DEFAULT_PROJECT)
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
      const packageName = workspacePackageName(project, name)
      const host = productHost(project)
      const destRoot = serviceRoot(project)

      ports[portKey(project, name)] = port
      writePorts(root, ports)

      const data = {
        name,
        Name,
        port,
        envName,
        urlVar,
        mountPath,
        packageName,
        language,
        project,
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
          destination: `${destRoot}/{{name}}`,
          templateFiles: `${templateRoot}/**`,
          base: templateRoot,
          data,
        },
        {
          type: "add",
          path: `${destRoot}/{{name}}/Dockerfile`,
          templateFile: dockerfile,
          data,
        },
      ]

      if (language === "python") {
        actions.push({
          type: "add",
          path: `${destRoot}/{{name}}/.python-version`,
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
            const vitePath = join(root, `${host}/vite.config.ts`)
            try {
              const source = readFileSync(vitePath, "utf8")
              if (!source.includes('"/api/v1"')) {
                return `${host}/vite.config.ts missing /api/v1 gateway proxy`
              }
              return `Gateway mount ${mountPath} (product shell already proxies /api/v1 → gateway)`
            } catch {
              return `${host} is missing; gateway mount ${mountPath} still registered`
            }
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
            ? `Created ${destRoot}/${name} (${language}) on :${port}, proxied at gateway ${mountPath}.${langHint} Run: pnpm --filter ${packageName} dev`
            : `Created ${destRoot}/${name} (${language}) on :${port}.${langHint} Run: pnpm --filter ${packageName} dev`
        )
      )

      return actions
    },
  })
}
