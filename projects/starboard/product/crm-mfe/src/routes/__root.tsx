import { AuthBoundary, OrgBoundary } from "@workspace/auth/react"
import { Outlet, createRootRoute } from "@tanstack/react-router"

import { CrmBrowseFrame } from "@/components/crm-sidebar"
import { RemoteError, RemoteNotFound } from "@/components/route-states"

export const Route = createRootRoute({
  component: () => (
    <div className="flex h-full min-h-0 flex-col">
      <AuthBoundary>
        <OrgBoundary>
          <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
            <CrmBrowseFrame>
              <Outlet />
            </CrmBrowseFrame>
          </div>
        </OrgBoundary>
      </AuthBoundary>
    </div>
  ),
  notFoundComponent: RemoteNotFound,
  errorComponent: RemoteError,
})
