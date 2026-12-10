import { createFileRoute } from "@tanstack/react-router"
import { useSession } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

export const Route = createFileRoute("/")({
  component: RateManagementPage,
})

async function echo(message: string) {
  const res = await fetch("/api/v1/rate-management/echo", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message }),
  })
  if (!res.ok) {
    throw new Error(`echo failed (${res.status})`)
  }
  return (await res.json()) as { id: string; message: string; service: string }
}

function RateManagementPage() {
  const { session } = useSession()
  const [result, setResult] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  return (
    <div className="flex flex-col gap-3 p-6">
      <h1 className="text-lg font-medium">Rate management</h1>
      <p className="text-sm text-muted-foreground">
        Signed in as <code>{session?.user.email}</code>. Calls{" "}
        <code>rate-management-svc</code> via gateway proxy.
      </p>
      <Button
        size="sm"
        disabled={pending}
        onClick={() => {
          setPending(true)
          void echo(`rate ping from ${session?.user.email}`)
            .then((body) => setResult(JSON.stringify(body)))
            .catch((err: Error) => toast.error(err.message))
            .finally(() => setPending(false))
        }}
      >
        {pending ? "Calling…" : "Call /api/v1/rate-management/echo"}
      </Button>
      {result ? (
        <pre className="overflow-auto bg-muted p-3 text-xs">{result}</pre>
      ) : null}
    </div>
  )
}
