import type { AnyRoute } from "@tanstack/react-router"

import type { RemoteName } from "@shell-host/remotes.manifest"

export async function loadRemoteContributions(_name: RemoteName) {}

export function loadRemoteRouteTree(
  _name: RemoteName
): Promise<{ routeTree: AnyRoute }> {
  return Promise.reject(new Error("No remotes registered"))
}
