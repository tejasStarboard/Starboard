declare module "feature-flags-mfe/App" {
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

declare module "admin-mfe/App" {
  import type { ComponentType } from "react"
  const App: ComponentType
  export default App
}

declare module "admin-mfe/routeTree" {
  import type { AnyRoute } from "@tanstack/react-router"
  export const routeTree: AnyRoute
}

declare module "admin-mfe/contributions" {
  export function register(): void
}
