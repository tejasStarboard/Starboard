import { useForm } from "@tanstack/react-form"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useAuth } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useCallback, useEffect, useState } from "react"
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

type OrgItem = {
  id: string
  name: string
  slug: string
  memberId: string
}

const createSchema = z.object({
  name: z.string().trim().min(1, "Organization name is required").max(120),
})

function SelectOrgPage() {
  const { session, isPending, refresh } = useAuth()
  const navigate = useNavigate()
  const { next: nextRaw } = Route.useSearch()
  const next = sanitizeNextParam(nextRaw)
  const [orgs, setOrgs] = useState<OrgItem[]>([])
  const [loadingOrgs, setLoadingOrgs] = useState(true)
  const [selectingId, setSelectingId] = useState<string | null>(null)

  const finish = useCallback(() => {
    if (assignNextUrl(next)) return
    void navigate({ to: "/" })
  }, [navigate, next])

  const loadOrgs = useCallback(async () => {
    setLoadingOrgs(true)
    try {
      const data = await apiFetch<{ items: OrgItem[] }>("/orgs")
      setOrgs(data.items)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load orgs")
    } finally {
      setLoadingOrgs(false)
    }
  }, [])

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
      return
    }
    void loadOrgs()
  }, [isPending, session, navigate, loadOrgs, next, finish])

  const selectOrg = async (organizationId: string) => {
    setSelectingId(organizationId)
    try {
      await apiFetch("/session/active-organization", {
        method: "POST",
        body: JSON.stringify({ organizationId }),
      })
      await refresh()
      finish()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to select org")
    } finally {
      setSelectingId(null)
    }
  }

  const form = useForm({
    defaultValues: { name: "" },
    validators: { onSubmit: createSchema },
    onSubmit: async ({ value }) => {
      try {
        await apiFetch("/orgs", {
          method: "POST",
          body: JSON.stringify({ name: value.name.trim() }),
        })
        await refresh()
        finish()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to create org")
      }
    },
  })

  if (isPending || !session || session.activeOrganizationId) {
    return null
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-8 p-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Choose an organization
        </h1>
        <p className="text-sm text-muted-foreground">
          Create a new workspace or continue with one you already belong to.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Your organizations</h2>
        {loadingOrgs ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : orgs.length === 0 ? (
          <Empty className="border border-dashed py-4">
            <EmptyHeader>
              <EmptyTitle>No organizations yet</EmptyTitle>
              <EmptyDescription>
                Create one below to continue.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {orgs.map((org) => (
              <li key={org.id}>
                <Button
                  variant="outline"
                  className="h-auto w-full justify-start px-3 py-3"
                  disabled={selectingId !== null}
                  onClick={() => void selectOrg(org.id)}
                >
                  <span className="flex flex-col items-start gap-0.5 text-left">
                    <span className="font-medium">{org.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {org.slug}
                      {selectingId === org.id ? " · Selecting…" : ""}
                    </span>
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Create organization</h2>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            <form.Field name="name">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="Acme Shipping"
                      autoComplete="organization"
                    />
                    {isInvalid ? (
                      <FieldError errors={field.state.meta.errors} />
                    ) : null}
                  </Field>
                )
              }}
            </form.Field>
          </FieldGroup>
          <Button type="submit" className="w-full">
            Create and continue
          </Button>
        </form>
      </section>
    </div>
  )
}
