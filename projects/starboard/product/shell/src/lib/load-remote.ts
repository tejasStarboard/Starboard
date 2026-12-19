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
  "quotes-mfe": () => import("quotes-mfe/contributions"),
  "settings-mfe": () => import("settings-mfe/contributions"),
  "rate-management-mfe": () => import("rate-management-mfe/contributions"),
  "crm-mfe": () => import("crm-mfe/contributions"),
  "os-mfe": () => import("os-mfe/contributions"),
  "network-mfe": () => import("network-mfe/contributions"),
  "billing-mfe": () => import("billing-mfe/contributions"),
  "analytics-mfe": () => import("analytics-mfe/contributions"),
  "templates-mfe": () => import("templates-mfe/contributions"),
  "bookings-mfe": () => import("bookings-mfe/contributions"),
  // <turbo-gen:contribution-loaders>
}

const routeTreeLoaders: Record<RemoteName, () => Promise<RouteTreeModule>> = {
  "quotes-mfe": () => import("quotes-mfe/routeTree"),
  "settings-mfe": () => import("settings-mfe/routeTree"),
  "rate-management-mfe": () => import("rate-management-mfe/routeTree"),
  "crm-mfe": () => import("crm-mfe/routeTree"),
  "os-mfe": () => import("os-mfe/routeTree"),
  "network-mfe": () => import("network-mfe/routeTree"),
  "billing-mfe": () => import("billing-mfe/routeTree"),
  "analytics-mfe": () => import("analytics-mfe/routeTree"),
  "templates-mfe": () => import("templates-mfe/routeTree"),
  "bookings-mfe": () => import("bookings-mfe/routeTree"),
  // <turbo-gen:route-tree-loaders>
}

export async function loadRemoteContributions(name: RemoteName) {
  const mod = await contributionLoaders[name]()
  mod.register()
}

export function loadRemoteRouteTree(name: RemoteName) {
  return routeTreeLoaders[name]()
}
