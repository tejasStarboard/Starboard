import type { PlopTypes } from "@turbo/gen"

import { runPnpmInstall } from "./lib/fs"
import { resetProductSkeleton } from "./reset"

export function registerResetGenerator(
  plop: PlopTypes.NodePlopAPI,
  root: string
) {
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
