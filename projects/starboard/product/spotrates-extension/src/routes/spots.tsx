import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/spots")({
  beforeLoad: () => {
    throw redirect({ to: "/" })
  },
})
