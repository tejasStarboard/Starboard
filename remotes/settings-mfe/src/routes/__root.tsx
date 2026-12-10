import { AuthBoundary, OrgBoundary } from "@workspace/auth/react"
import { Outlet, createRootRoute } from "@tanstack/react-router"

import { RemoteError, RemoteNotFound } from "@/components/route-states"

export const Route = createRootRoute({
  component: () => (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <AuthBoundary>
        <OrgBoundary>
          <Outlet />
        </OrgBoundary>
      </AuthBoundary>
    </div>
  ),
  notFoundComponent: RemoteNotFound,
  errorComponent: RemoteError,
})
