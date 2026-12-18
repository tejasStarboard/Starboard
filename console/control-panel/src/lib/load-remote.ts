import type { AnyRoute } from "@tanstack/react-router"

import type { RemoteName } from "../remotes.manifest"

type ContributionsModule = {
  register: () => void
}

type RouteTreeModule = {
  routeTree: AnyRoute
}

const contributionLoaders: Record<
  RemoteName,
  () => Promise<ContributionsModule>
> = {
  "feature-flags-mfe": () => import("feature-flags-mfe/contributions"),
  "admin-mfe": () => import("admin-mfe/contributions"),
}

const routeTreeLoaders: Record<RemoteName, () => Promise<RouteTreeModule>> = {
  "feature-flags-mfe": () => import("feature-flags-mfe/routeTree"),
  "admin-mfe": () => import("admin-mfe/routeTree"),
}

export async function loadRemoteContributions(name: RemoteName) {
  const mod = await contributionLoaders[name]()
  mod.register()
}

export function loadRemoteRouteTree(name: RemoteName) {
  return routeTreeLoaders[name]()
}
