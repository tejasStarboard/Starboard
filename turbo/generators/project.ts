import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import type { PlopTypes } from "@turbo/gen"

import { runPnpmInstall } from "./lib/fs"
import {
  domainRoot,
  productRoot,
  serviceRoot,
  validateProjectName,
  workerRoot,
} from "./lib/projects"

export function registerProjectGenerator(
  plop: PlopTypes.NodePlopAPI,
  root: string
) {
  plop.setGenerator("project", {
    description:
      "Create projects/<name> with empty product, services, workers, and domains folders",
    prompts: [
      {
        type: "input",
        name: "name",
        message: "Project name (kebab-case) → projects/<name>",
        validate(value: string) {
          return validateProjectName(value, root, false)
        },
      },
    ],
    actions(answers) {
      if (!answers) return []
      const name = String(answers.name)
      return [
        () => {
          for (const dir of [
            productRoot(name),
            serviceRoot(name),
            workerRoot(name),
            domainRoot(name),
          ]) {
            mkdirSync(join(root, dir), { recursive: true })
            writeFileSync(join(root, dir, ".gitkeep"), "")
          }
          writeFileSync(
            join(root, "projects", name, "README.md"),
            `# ${name}

Product packages live under \`product/\`, \`services/\`, \`workers/\`, and \`domains/\`.

Scaffold with:

\`\`\`bash
pnpm gen:remote
pnpm gen:service
pnpm gen:worker
\`\`\`

Choose project \`${name}\` when prompted. Default \`pnpm dev\` still runs Starboard.
`
          )
          return `Created projects/${name}`
        },
        () =>
          runPnpmInstall(
            root,
            `Created projects/${name}. Next: add a product/shell host, then pnpm gen:remote / gen:service / gen:worker`
          ),
      ]
    },
  })
}
