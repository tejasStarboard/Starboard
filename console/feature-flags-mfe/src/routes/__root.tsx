import { AuthBoundary } from "@workspace/auth/react"
import { Outlet, createRootRoute } from "@tanstack/react-router"

import { RemoteError, RemoteNotFound } from "@/components/route-states"

export const Route = createRootRoute({
  component: () => (
    <div className="flex h-full min-h-0 flex-col">
      <AuthBoundary loginHref="http://localhost:5100/login">
        <div className="flex min-h-0 w-full flex-1 flex-col overflow-auto">
          <Outlet />
        </div>
      </AuthBoundary>
    </div>
  ),
  notFoundComponent: RemoteNotFound,
  errorComponent: RemoteError,
})
