import type { PlopTypes } from "@turbo/gen"

import { registerProjectGenerator } from "./project"
import { registerRemoteGenerator } from "./remote"
import { registerResetGenerator } from "./reset-generator"
import { registerServiceGenerator } from "./service"
import { registerWorkerGenerator } from "./worker"

export default function generator(plop: PlopTypes.NodePlopAPI) {
  const root = plop.getDestBasePath()
  registerProjectGenerator(plop, root)
  registerRemoteGenerator(plop, root)
  registerServiceGenerator(plop, root)
  registerWorkerGenerator(plop, root)
  registerResetGenerator(plop, root)
}
