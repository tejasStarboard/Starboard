import {
  ArrowCounterClockwiseIcon,
  BuildingsIcon,
  MagnifyingGlassIcon,
  TruckIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { useSession } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from "@workspace/ui/components/combobox"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useMemo, useState } from "react"

import {
  carrierCredentialsSchema,
  type CarrierCredentials,
  type CarrierListItem,
} from "@/lib/settings-schemas"

type CarriersResponse = {
  carriers: CarrierListItem[]
}

const CARRIER_ACCENTS: Record<string, string> = {
  msc: "#f5c518",
  maersk: "#42b0d5",
  "cma-cgm": "#e31c23",
  "hapag-lloyd": "#f08a24",
  one: "#6b2d8b",
  oocl: "#d32f2f",
  hls: "#0d9488",
  "ecu-worldwide": "#16a34a",
  "vanguard-logistics": "#1e3a5f",
  odyssey: "#2563eb",
}

async function fetchCarriers(): Promise<CarrierListItem[]> {
  const res = await fetch("/api/v1/settings/carriers", {
    credentials: "include",
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Failed to load carriers (${res.status})`)
  }
  const data = (await res.json()) as CarriersResponse
  return data.carriers
}

async function saveCarrierCredentials(
  slug: string,
  credentials: CarrierCredentials
): Promise<CarrierListItem> {
  const res = await fetch(`/api/v1/settings/carriers/${slug}`, {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(credentials),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(
      body?.message ?? `Failed to save credentials (${res.status})`
    )
  }
  return (await res.json()) as CarrierListItem
}

async function clearCarrierCredentials(slug: string): Promise<CarrierListItem> {
  const res = await fetch(`/api/v1/settings/carriers/${slug}`, {
    method: "DELETE",
    credentials: "include",
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(
      body?.message ?? `Failed to clear credentials (${res.status})`
    )
  }
  return (await res.json()) as CarrierListItem
}

function CarrierCredentialsForm({
  carrier,
  onCancel,
  onSaved,
  onCleared,
}: {
  carrier: CarrierListItem
  onCancel: () => void
  onSaved: (carrier: CarrierListItem) => void
  onCleared: (carrier: CarrierListItem) => void
}) {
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
        const updated = await saveCarrierCredentials(carrier.slug, parsed.data)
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
      const updated = await clearCarrierCredentials(carrier.slug)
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
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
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
      <DialogFooter className="gap-2 sm:justify-between">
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

function CarrierCredentialsDialog({
  carrier,
  open,
  onOpenChange,
  onSaved,
}: {
  carrier: CarrierListItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: (carrier: CarrierListItem) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {carrier ? `${carrier.name} credentials` : "Carrier credentials"}
          </DialogTitle>
          <DialogDescription>
            Username and password are stored in Vault. They are never saved in
            the database.
          </DialogDescription>
        </DialogHeader>
        {carrier ? (
          <CarrierCredentialsForm
            key={`${carrier.slug}-${carrier.configured}-${carrier.username ?? ""}`}
            carrier={carrier}
            onCancel={() => onOpenChange(false)}
            onSaved={(updated) => {
              onSaved(updated)
              onOpenChange(false)
            }}
            onCleared={(updated) => {
              onSaved(updated)
              onOpenChange(false)
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function CarrierCard({
  carrier,
  selected,
  onSelect,
}: {
  carrier: CarrierListItem
  selected: boolean
  onSelect: () => void
}) {
  const accent = CARRIER_ACCENTS[carrier.slug] ?? "#64748b"

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onSelect()
        }
      }}
      className={cn(
        "min-h-52 w-full max-w-96 min-w-[18rem] flex-1 cursor-pointer gap-0 py-0 transition-[box-shadow,ring-color]",
        "hover:ring-foreground/20",
        selected && "shadow-md ring-foreground/40"
      )}
      style={{ borderTopWidth: 4, borderTopColor: accent }}
    >
      <CardHeader className="border-b-0 pb-0">
        <CardAction>
          <Badge variant="outline">{carrier.type}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 items-center justify-center px-5 py-6">
        <CardTitle className="text-center text-base font-semibold tracking-tight">
          {carrier.name}
        </CardTitle>
      </CardContent>
      <CardFooter className="justify-between gap-3">
        <CardDescription className="min-w-0 truncate">
          {carrier.configured
            ? (carrier.username ?? "Credentials saved")
            : "Not connected"}
        </CardDescription>
        <Badge variant={carrier.configured ? "default" : "outline"}>
          {carrier.configured ? "Login saved" : "Not set"}
        </Badge>
      </CardFooter>
    </Card>
  )
}

export function CarriersView() {
  const { session, isPending } = useSession()
  const [carriers, setCarriers] = useState<
    CarrierListItem[] | null | undefined
  >(undefined)
  const [editing, setEditing] = useState<CarrierListItem | null>(null)
  const [search, setSearch] = useState("")
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!session?.activeOrganizationId) {
      setCarriers(null)
      return
    }

    let cancelled = false
    setCarriers(undefined)

    void fetchCarriers()
      .then((items) => {
        if (!cancelled) setCarriers(items)
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setCarriers(null)
          toast.error(err.message)
        }
      })

    return () => {
      cancelled = true
    }
  }, [session?.activeOrganizationId, reloadKey])

  const typeOptions = useMemo(() => {
    if (!carriers) return []
    return [...new Set(carriers.map((carrier) => carrier.type))].sort()
  }, [carriers])

  const filteredCarriers = useMemo(() => {
    if (!carriers) return []
    const query = search.trim().toLowerCase()
    return carriers.filter((carrier) => {
      if (selectedTypes.length > 0 && !selectedTypes.includes(carrier.type)) {
        return false
      }
      if (!query) return true
      return (
        carrier.name.toLowerCase().includes(query) ||
        carrier.slug.toLowerCase().includes(query) ||
        carrier.type.toLowerCase().includes(query) ||
        (carrier.username?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [carriers, search, selectedTypes])

  if (isPending || !carriers) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-full max-w-xl" />
        <div className="flex flex-wrap gap-4">
          <Skeleton className="h-52 min-w-[18rem] flex-1" />
          <Skeleton className="h-52 min-w-[18rem] flex-1" />
          <Skeleton className="h-52 min-w-[18rem] flex-1" />
        </div>
      </div>
    )
  }

  if (!session?.activeOrganizationId) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BuildingsIcon weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>No organization selected</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Select an organization to manage carrier credentials.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (!carriers) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <WarningCircleIcon weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>Could not load carriers</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Something went wrong while loading carriers. Refresh and try again.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            <ArrowCounterClockwiseIcon data-icon="inline-start" />
            Refresh
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-start gap-2">
        <InputGroup className="max-w-md min-w-[16rem] flex-1">
          <InputGroupAddon>
            <MagnifyingGlassIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search carriers…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search carriers"
          />
        </InputGroup>
        <Combobox
          items={typeOptions}
          multiple
          value={selectedTypes}
          onValueChange={(value) => setSelectedTypes(value ?? [])}
        >
          <ComboboxChips
            className="max-w-xs min-w-[12rem]"
            aria-label="Filter by type"
          >
            <ComboboxValue>
              {selectedTypes.map((type) => (
                <ComboboxChip key={type}>{type}</ComboboxChip>
              ))}
            </ComboboxValue>
            <ComboboxChipsInput
              placeholder={selectedTypes.length > 0 ? "" : "Filter types…"}
            />
          </ComboboxChips>
          <ComboboxContent>
            <ComboboxEmpty>No types found.</ComboboxEmpty>
            <ComboboxList>
              {(type) => (
                <ComboboxItem key={type} value={type}>
                  {type}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      {filteredCarriers.length === 0 ? (
        <Empty className="h-full bg-muted/30">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <TruckIcon weight="duotone" />
            </EmptyMedia>
            <EmptyTitle>No matching carriers</EmptyTitle>
            <EmptyDescription className="max-w-xs text-pretty">
              Try a different search or type filter.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-wrap gap-4">
          {filteredCarriers.map((carrier) => (
            <CarrierCard
              key={carrier.id}
              carrier={carrier}
              selected={editing?.slug === carrier.slug}
              onSelect={() => setEditing(carrier)}
            />
          ))}
        </div>
      )}

      <CarrierCredentialsDialog
        carrier={editing}
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        onSaved={(updated) => {
          setCarriers(
            (current) =>
              current?.map((item) =>
                item.slug === updated.slug ? updated : item
              ) ?? null
          )
        }}
      />
    </div>
  )
}
