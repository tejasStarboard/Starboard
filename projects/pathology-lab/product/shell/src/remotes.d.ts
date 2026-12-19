declare module "quotes-mfe/App" {
  import type { ComponentType } from "react"
  const App: ComponentType
  export default App
}

declare module "quotes-mfe/routeTree" {
  import type { AnyRoute } from "@tanstack/react-router"
  export const routeTree: AnyRoute
}

declare module "quotes-mfe/contributions" {
  export function register(): void
}
