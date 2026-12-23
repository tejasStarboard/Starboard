import { useForm } from "@tanstack/react-form"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Separator } from "@workspace/ui/components/separator"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useState } from "react"

import { useCarrierMutations } from "@/hooks/use-settings-queries"
import {
  carrierCredentialsSchema,
  type CarrierCredentials,
  type CarrierListItem,
} from "@/lib/settings-schemas"

function CarrierCredentialsForm({
  carrier,
  orgId,
  onCancel,
  onSaved,
  onCleared,
}: {
  carrier: CarrierListItem
  orgId: string
  onCancel: () => void
  onSaved: (carrier: CarrierListItem) => void
  onCleared: (carrier: CarrierListItem) => void
}) {
  const mutations = useCarrierMutations(orgId)
  const [clearing, setClearing] = useState(false)
  const form = useForm({
    defaultValues: {
      username: carrier.username ?? "",
      password: "",
    } satisfies CarrierCredentials,
    onSubmit: async ({ value }) => {
      const parsed = carrierCredentialsSchema.safeParse(value)
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message ?? "Invalid credentials")
        return
      }
      try {
        const updated = await mutations.save.mutateAsync({
          slug: carrier.slug,
          credentials: parsed.data,
        })
        onSaved(updated)
        toast.success(`Saved ${carrier.name} credentials`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Save failed")
      }
    },
  })

  async function handleClear() {
    setClearing(true)
    try {
      const updated = await mutations.clear.mutateAsync(carrier.slug)
      onCleared(updated)
      toast.success(`Cleared ${carrier.name} credentials`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Clear failed")
    } finally {
      setClearing(false)
    }
  }

  return (
    <form
      className="flex flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="p-4">
        <form.Field
          name="username"
          validators={{
            onChange: ({ value }) => {
              const result =
                carrierCredentialsSchema.shape.username.safeParse(value)
              if (result.success) return undefined
              const message = result.error.issues[0]?.message
              return message ? { message } : undefined
            },
          }}
        >
          {(field) => (
            <Field data-invalid={field.state.meta.errors.length > 0}>
              <FieldLabel htmlFor={field.name}>Username</FieldLabel>
              <Input
                id={field.name}
                name={field.name}
                autoComplete="off"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
        <form.Field
          name="password"
          validators={{
            onChange: ({ value }) => {
              const result =
                carrierCredentialsSchema.shape.password.safeParse(value)
              if (result.success) return undefined
              const message = result.error.issues[0]?.message
              return message ? { message } : undefined
            },
          }}
        >
          {(field) => (
            <Field data-invalid={field.state.meta.errors.length > 0}>
              <FieldLabel htmlFor={field.name}>Password</FieldLabel>
              <Input
                id={field.name}
                name={field.name}
                type="password"
                autoComplete="new-password"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
      </FieldGroup>
      <Separator />
      <DialogFooter className="gap-2 p-4 sm:justify-between">
        {carrier.configured ? (
          <Button
            type="button"
            variant="outline"
            disabled={clearing}
            onClick={() => void handleClear()}
          >
            {clearing ? "Clearing…" : "Clear credentials"}
          </Button>
        ) : null}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button type="submit" disabled={isSubmitting || clearing}>
                {isSubmitting ? "Saving…" : "Save credentials"}
              </Button>
            )}
          </form.Subscribe>
        </div>
      </DialogFooter>
    </form>
  )
}

export function CarrierCredentialsDialog({
  carrier,
  orgId,
  open,
  onOpenChange,
  onSaved,
}: {
  carrier: CarrierListItem | null
  orgId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (carrier: CarrierListItem) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        <DialogHeader className="p-4">
          <DialogTitle>
            {carrier ? `${carrier.name} credentials` : "Carrier credentials"}
          </DialogTitle>
          <DialogDescription>
            Username and password are stored in Vault. They are never saved in
            the database.
          </DialogDescription>
        </DialogHeader>
        <Separator />
        {carrier ? (
          <CarrierCredentialsForm
            key={`${carrier.slug}-${carrier.configured}-${carrier.username ?? ""}`}
            carrier={carrier}
            orgId={orgId}
            onCancel={() => onOpenChange(false)}
            onSaved={(updated) => {
              onSaved?.(updated)
              onOpenChange(false)
            }}
            onCleared={(updated) => {
              onSaved?.(updated)
              onOpenChange(false)
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
