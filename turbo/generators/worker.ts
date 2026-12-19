import type { PlopTypes } from "@turbo/gen"

import { runPnpmInstall } from "./lib/fs"
import { pascalCase, toEnvName, validateKebabName } from "./lib/names"
import { nextPort, readPorts, writePorts } from "./lib/ports"
import {
  DEFAULT_PROJECT,
  listProjects,
  portKey,
  workerPackageName,
  workerRoot,
} from "./lib/projects"

export function registerWorkerGenerator(
  plop: PlopTypes.NodePlopAPI,
  root: string
) {
  plop.setGenerator("worker", {
    description:
      "Scaffold a background worker under projects/<project>/workers (Bun or Python; health host; no gateway proxy)",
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
        message:
          "Worker name (kebab-case) → projects/<project>/workers/<name>",
        validate(value: string, answers?: { project?: string }) {
          return validateKebabName(
            value,
            root,
            "worker",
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
    ],
    actions(answers) {
      if (!answers) return []
      const project = String(answers.project ?? DEFAULT_PROJECT)
      const name = String(answers.name)
      const language =
        String(answers.language ?? "bun") === "python" ? "python" : "bun"
      const ports = readPorts(root)
      const port = nextPort(ports, 5400)
      const envName = toEnvName(name)
      const Name = pascalCase(name)
      const packageName = workerPackageName(project, name)
      const destRoot = workerRoot(project)

      ports[portKey(project, name)] = port
      writePorts(root, ports)

      const data = {
        name,
        Name,
        port,
        envName,
        packageName,
        language,
        project,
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
          templateFile: "templates/worker-python/.python-version.hbs",
          data,
        })
      }

      actions.push(() =>
        runPnpmInstall(
          root,
          language === "python"
            ? `Created ${destRoot}/${name} (python) on :${port}. Install uv, then \`uv sync\` in ${destRoot}/${name}. Run: pnpm --filter ${packageName} dev`
            : `Created ${destRoot}/${name} (bun) on :${port}. Run: pnpm --filter ${packageName} dev`
        )
      )

      return actions
    },
  })
}
