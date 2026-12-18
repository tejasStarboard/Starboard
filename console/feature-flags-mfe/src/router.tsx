import { createRouter } from "@tanstack/react-router"

import { routeTree } from "./routeTree.gen"

/** Standalone only. Control panel mounts the same route tree with its own basepath. */
export function createAppRouter() {
  return createRouter({
    routeTree,
    basepath: "/",
  })
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
