import type { PlopTypes } from "@turbo/gen"

import { runPnpmInstall } from "./lib/fs"
import {
  pascalCase,
  toEnvName,
  validateKebabName,
  WORKER_ROOT,
} from "./lib/names"
import { nextPort, readPorts, writePorts } from "./lib/ports"

export function registerWorkerGenerator(
  plop: PlopTypes.NodePlopAPI,
  root: string
) {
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

}
