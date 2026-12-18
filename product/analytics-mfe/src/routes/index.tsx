import { createFileRoute } from "@tanstack/react-router"
import { useSession } from "@workspace/auth/react"

export const Route = createFileRoute("/")({
  component: HomePage,
})

function HomePage() {
  const { session } = useSession()

  return (
    <div className="flex flex-col gap-2 p-6">
      <h1 className="text-lg font-medium">Analytics</h1>
      <p className="text-sm text-muted-foreground">
        Remote app mounted at <code>/analytics</code>
        {session ? (
          <>
            {" "}
            · signed in as <code>{session.user.email}</code>
          </>
        ) : null}
        .
      </p>
    </div>
  )
}
