import { Outlet, createRootRoute } from "@tanstack/react-router"

import { ShellNotFound } from "@/components/shell-not-found"

export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: ShellNotFound,
})
