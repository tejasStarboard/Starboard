import { existsSync } from "node:fs"
import { join } from "node:path"

import type { PlopTypes } from "@turbo/gen"

import { runPnpmInstall } from "./lib/fs"
import {
  camelCase,
  pascalCase,
  REMOTE_SUFFIX,
  stripSuffix,
  titleCase,
  toEnvName,
  validateKebabName,
} from "./lib/names"
import { nextPort, readPorts, writePorts } from "./lib/ports"
import {
  DEFAULT_PROJECT,
  listProjects,
  portKey,
  productHost,
  productRoot,
  remotePackageName,
} from "./lib/projects"
import { clearOtherDefaultEntries } from "./reset"

export function registerRemoteGenerator(
  plop: PlopTypes.NodePlopAPI,
  root: string
) {
  plop.setGenerator("remote", {
    description:
      "Scaffold a Vite Module Federation remote under projects/<project>/product and wire that project's shell",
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
        message: `Remote name (kebab-case, must end with ${REMOTE_SUFFIX}) → projects/<project>/product/<name>`,
        validate(value: string, answers?: { project?: string }) {
          return validateKebabName(
            value,
            root,
            "remote",
            answers?.project ?? DEFAULT_PROJECT
          )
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
      const project = String(answers.project ?? DEFAULT_PROJECT)
      const name = String(answers.name)
      const host = productHost(project)
      if (!existsSync(join(root, host, "package.json"))) {
        return [
          () =>
            `${host} is missing. Add a shell host for projects/${project} before scaffolding remotes.`,
        ]
      }
      const basepath = String(answers.basepath)
      const navLabel = String(answers.navLabel)
      const placement = String(answers.placement ?? "primary")
      const defaultEntry =
        answers.defaultEntry === true || answers.defaultEntry === "true"
      const ports = readPorts(root)
      const port = nextPort(ports, 5101)
      const envName = toEnvName(name)
      const varName = `VITE_REMOTE_${envName}_URL`
      const packageName = remotePackageName(project, name)

      ports[portKey(project, name)] = port
      writePorts(root, ports)

      const data = {
        name,
        packageName,
        project,
        basepath,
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
          clearOtherDefaultEntries(root, project)
          return "Cleared defaultEntry on existing remotes"
        })
      }

      actions.push(
        {
          type: "addMany",
          destination: `${productRoot(project)}/{{name}}`,
          templateFiles: "templates/remote/**",
          base: "templates/remote",
          data,
        },
        {
          type: "modify",
          path: `${host}/src/remotes.manifest.ts`,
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
          path: `${host}/.env.example`,
          template: `{{varName}}=http://localhost:{{port}}/remoteEntry.js\n`,
          data,
        },
        {
          type: "modify",
          path: `${host}/vite.config.ts`,
          pattern: /(\/\/ <turbo-gen:remote-entries>)/,
          template: `const {{camelName}}Entry =
    env.{{varName}} ?? remoteEntryUrl({{port}})
  $1`,
          data,
        },
        {
          type: "modify",
          path: `${host}/vite.config.ts`,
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
          path: `${host}/src/remotes.d.ts`,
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
          path: `${host}/src/lib/fallback-nav.ts`,
          pattern: /(\/\/ <turbo-gen:fallback-nav>)/,
          template:
            placement === "secondary"
              ? `{
    id: "{{name}}",
    title: "{{navLabel}}",
    icon: generatedRemoteIcon,
    to: "{{basepath}}",
    order: 50,
    placement: "secondary",
  },
  $1`
              : `{
    id: "{{name}}",
    title: "{{navLabel}}",
    icon: generatedRemoteIcon,
    to: "{{basepath}}",
    order: 50,
  },
  $1`,
          data,
        },
        {
          type: "modify",
          path: `${host}/src/lib/load-remote.ts`,
          pattern: /(\/\/ <turbo-gen:contribution-loaders>)/,
          template: `"{{name}}": () => import("{{name}}/contributions"),
  $1`,
          data,
        },
        {
          type: "modify",
          path: `${host}/src/lib/load-remote.ts`,
          pattern: /(\/\/ <turbo-gen:route-tree-loaders>)/,
          template: `"{{name}}": () => import("{{name}}/routeTree"),
  $1`,
          data,
        },
        () =>
          runPnpmInstall(
            root,
            `Created ${productRoot(project)}/${name} on :${port} (placement=${placement}${defaultEntry ? ", defaultEntry" : ""}). Run: pnpm --filter ${packageName} dev`
          )
      )

      return actions
    },
  })
}
