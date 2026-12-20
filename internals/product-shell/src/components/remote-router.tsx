import {
  RouterProvider,
  createRouter,
  useRouter,
  type AnyRoute,
  type RouterHistory,
} from "@tanstack/react-router"
import { useState } from "react"

type RemoteRouterProps = {
  routeTree: AnyRoute
  basepath: string
}

/**
 * Mount a remote's file-based route tree as a nested router under `basepath`.
 *
 * Nested TanStack routers + Module Federation need:
 * - scoped history (ignore URL changes outside this remote)
 * - restore `window.__TSR_ROUTER__` to the shell (createRouter steals it; HMR patches by id)
 */
export function RemoteRouter({ routeTree, basepath }: RemoteRouterProps) {
  const shellRouter = useRouter()

  const [router] = useState(() => {
    const remoteRouter = createRouter({
      routeTree,
      basepath,
      history: scopeHistory(shellRouter.history, basepath),
      Wrap: ({ children }) => (
        <div className="flex h-full min-h-0 flex-1 flex-col">{children}</div>
      ),
      InnerWrap: ({ children }) => (
        <div className="flex h-full min-h-0 flex-1 flex-col">{children}</div>
      ),
    })
    window.__TSR_ROUTER__ = shellRouter
    return remoteRouter
  })

  return <RouterProvider router={router} />
}

function scopeHistory(history: RouterHistory, basepath: string): RouterHistory {
  const isInScope = () => {
    const { pathname } = history.location
    return pathname === basepath || pathname.startsWith(`${basepath}/`)
  }

  const scoped: RouterHistory = Object.create(history) as RouterHistory
  scoped.subscribe = (cb) =>
    history.subscribe((event) => {
      if (isInScope()) cb(event)
    })
  return scoped
}
