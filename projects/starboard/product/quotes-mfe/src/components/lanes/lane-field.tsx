import type { ReactNode } from "react"

import type { LaneDraftForm } from "@/components/lanes/lane-form"

export function LaneField({
  form,
  children,
}: {
  form?: LaneDraftForm
  children: ReactNode
}) {
  if (!form) return children
  return <form.Field name="lanes">{() => children}</form.Field>
}
