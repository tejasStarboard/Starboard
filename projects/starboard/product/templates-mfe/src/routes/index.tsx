import { createFileRoute } from "@tanstack/react-router"

import { TemplateDashboard } from "@/components/dashboard/template-dashboard"

export const Route = createFileRoute("/")({
  component: TemplateDashboard,
})
