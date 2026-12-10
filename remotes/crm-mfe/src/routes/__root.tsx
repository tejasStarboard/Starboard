import { AuthBoundary, OrgBoundary } from "@workspace/auth/react"
import { Outlet, createRootRoute } from "@tanstack/react-router"

import { RemoteError, RemoteNotFound } from "@/components/route-states"

export const Route = createRootRoute({
  component: () => (
    <div className="flex h-full min-h-0 flex-col">
      <AuthBoundary>
        <OrgBoundary>
          <div className="mx-auto flex min-h-0 w-full max-w-screen-xl flex-1 flex-col overflow-auto">
            <Outlet />
          </div>
        </OrgBoundary>
      </AuthBoundary>
    </div>
  ),
  notFoundComponent: RemoteNotFound,
  errorComponent: RemoteError,
})
