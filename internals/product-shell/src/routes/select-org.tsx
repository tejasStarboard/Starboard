import { useForm } from "@tanstack/react-form"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useAuth } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useCallback, useEffect } from "react"
import { z } from "zod"

import { apiFetch } from "@/lib/api"
import { assignNextUrl, sanitizeNextParam } from "@/lib/next-url"

const selectOrgSearchSchema = z.object({
  next: z.string().optional(),
})

export const Route = createFileRoute("/select-org")({
  validateSearch: selectOrgSearchSchema,
  component: SelectOrgPage,
})

const inviteSchema = z.object({
  token: z.string().trim().min(16, "Enter the invite token from your email"),
})

function SelectOrgPage() {
  const { session, isPending, refresh, signOut } = useAuth()
  const navigate = useNavigate()
  const { next: nextRaw } = Route.useSearch()
  const next = sanitizeNextParam(nextRaw)

  const finish = useCallback(() => {
    if (assignNextUrl(next)) return
    void navigate({ to: "/" })
  }, [navigate, next])

  const onSignOut = async () => {
    await signOut()
    await navigate({ to: "/login" })
  }

  useEffect(() => {
    if (isPending) return
    if (!session) {
      void navigate({
        to: "/login",
        search: next ? { next } : {},
      })
      return
    }
    if (session.isSuperAdmin || session.activeOrganizationId) {
      finish()
    }
  }, [isPending, session, navigate, next, finish])

  const form = useForm({
    defaultValues: { token: "" },
    validators: { onSubmit: inviteSchema },
    onSubmit: async ({ value }) => {
      try {
        await apiFetch("/invites/accept", {
          method: "POST",
          body: JSON.stringify({ token: value.token.trim() }),
        })
        await refresh()
        finish()
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to accept invite"
        )
      }
    },
  })

  if (isPending || !session || session.activeOrganizationId) {
    return null
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-4 p-4 sm:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">Waiting for an invite</h1>
        <p className="text-sm text-muted-foreground">
          Your account joins the organization you are invited to. Paste the
          invite token from your email.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
        className="flex flex-col gap-4"
      >
        <FieldGroup>
          <form.Field name="token">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={isInvalid || undefined}>
                  <FieldLabel htmlFor={field.name}>Invite token</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="Paste invite token"
                    autoComplete="off"
                  />
                  {isInvalid ? (
                    <FieldError errors={field.state.meta.errors} />
                  ) : null}
                </Field>
              )
            }}
          </form.Field>
        </FieldGroup>
        <FieldGroup className="flex-row gap-2">
          <Button type="submit" className="flex-1">
            Accept invite
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => void onSignOut()}
          >
            Sign out
          </Button>
        </FieldGroup>
      </form>
    </div>
  )
}
