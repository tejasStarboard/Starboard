import {
  Link,
  Outlet,
  createRootRoute,
  useRouterState,
} from "@tanstack/react-router"
import { Separator } from "@workspace/ui/components/separator"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { Toaster } from "sonner"

export const Route = createRootRoute({
  component: RootLayout,
})

function RootLayout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const tab = pathname === "/sessions" ? "carriers" : "spots"

  return (
    <div className="flex min-h-svh justify-center bg-muted/40 text-foreground">
      <div className="flex min-h-svh w-full max-w-md flex-col border bg-background">
        <Tabs value={tab}>
          <TabsList variant="line" className="h-auto w-full rounded-none px-4">
            <TabsTrigger
              value="spots"
              render={<Link to="/" />}
              nativeButton={false}
            >
              Spots
            </TabsTrigger>
            <TabsTrigger
              value="carriers"
              render={<Link to="/sessions" />}
              nativeButton={false}
            >
              Carriers
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Separator />
        <main className="flex-1 p-4">
          <Outlet />
        </main>
      </div>
      <Toaster
        position="bottom-center"
        closeButton
        toastOptions={{
          className: "rounded-none",
        }}
      />
    </div>
  )
}
