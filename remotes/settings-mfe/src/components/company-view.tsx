import {
  ArrowCounterClockwiseIcon,
  BuildingsIcon,
  CameraIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { useSession } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Separator } from "@workspace/ui/components/separator"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useEffect, useRef, useState, type ChangeEvent } from "react"

import {
  companySettingsPatchSchema,
  companySettingsSchema,
  type CompanySettings,
  type CompanySettingsPatch,
} from "@/lib/settings-schemas"

type CompanyResponse = {
  id: string
  name: string
  slug: string
  legalName: string
  website: string
  phone: string
  taxId: string
  addressLine1: string
  addressLine2: string
  zip: string
  city: string
  state: string
  country: string
  logoKey: string | null
  logoUrl: string | null
}

const MAX_LOGO_BYTES = 50 * 1024
const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
])

const COUNTRIES = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "GB", label: "United Kingdom" },
  { value: "NL", label: "Netherlands" },
  { value: "DE", label: "Germany" },
  { value: "SG", label: "Singapore" },
  { value: "IN", label: "India" },
  { value: "AU", label: "Australia" },
] as const

function countryLabel(code: string) {
  return COUNTRIES.find((item) => item.value === code)?.label ?? code
}

function displayWebsite(website: string) {
  return website
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/$/, "")
}

function joinParts(parts: Array<string | null | undefined>, separator: string) {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(separator)
}

function initialsFrom(name: string) {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase()
  }
  return (parts[0] ?? name).slice(0, 2).toUpperCase() || "?"
}

function toFormValues(company: CompanyResponse): CompanySettings {
  return {
    name: company.name,
    legalName: company.legalName,
    website: company.website,
    phone: company.phone,
    taxId: company.taxId,
    addressLine1: company.addressLine1,
    addressLine2: company.addressLine2,
    zip: company.zip,
    city: company.city,
    state: company.state,
    country: company.country || "US",
  }
}

async function fetchCompany(): Promise<CompanyResponse> {
  const res = await fetch("/api/v1/settings/company", {
    credentials: "include",
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Failed to load company (${res.status})`)
  }
  return (await res.json()) as CompanyResponse
}

async function saveCompany(
  patch: CompanySettingsPatch
): Promise<CompanyResponse> {
  const res = await fetch("/api/v1/settings/company", {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Failed to save company (${res.status})`)
  }
  return (await res.json()) as CompanyResponse
}

function dirtyCompanyPatch(
  values: CompanySettings,
  fieldMeta: Record<string, { isDirty?: boolean } | undefined>
): CompanySettingsPatch {
  const patch: CompanySettingsPatch = {}
  for (const key of Object.keys(values) as Array<keyof CompanySettings>) {
    if (fieldMeta[key]?.isDirty) {
      Object.assign(patch, { [key]: values[key] })
    }
  }
  return companySettingsPatchSchema.parse(patch)
}

async function uploadLogo(file: File): Promise<CompanyResponse> {
  const form = new FormData()
  form.set("file", file)
  const res = await fetch("/api/v1/settings/company/logo", {
    method: "PUT",
    credentials: "include",
    body: form,
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Upload failed (${res.status})`)
  }
  return (await res.json()) as CompanyResponse
}

export function CompanyView() {
  const { session, isPending } = useSession()
  const [company, setCompany] = useState<CompanyResponse | null | undefined>(
    undefined
  )
  const [formKey, setFormKey] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!session?.activeOrganizationId) {
      setCompany(null)
      return
    }

    let cancelled = false
    setCompany(undefined)

    void fetchCompany()
      .then((item) => {
        if (cancelled) return
        setCompany(item)
        setFormKey(0)
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setCompany(null)
          toast.error(err.message)
        }
      })

    return () => {
      cancelled = true
    }
  }, [session?.activeOrganizationId, reloadKey])

  if (isPending || company === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16" />
        <Skeleton className="h-40" />
        <Skeleton className="h-32" />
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
            Select an organization to manage company settings.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (company === null) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <WarningCircleIcon weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>Could not load organization</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Something went wrong while loading company settings. Refresh and try
            again.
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
    <CompanyForm
      key={`${company.id}:${formKey}`}
      company={company}
      onCompanySaved={(saved) => {
        setCompany(saved)
        setFormKey((value) => value + 1)
      }}
      onLogoSaved={(saved) => {
        setCompany((prev) =>
          prev
            ? { ...prev, logoKey: saved.logoKey, logoUrl: saved.logoUrl }
            : saved
        )
      }}
    />
  )
}

function CompanyForm({
  company,
  onCompanySaved,
  onLogoSaved,
}: {
  company: CompanyResponse
  onCompanySaved: (company: CompanyResponse) => void
  onLogoSaved: (company: CompanyResponse) => void
}) {
  const [logoUrl, setLogoUrl] = useState<string | null>(company.logoUrl)
  const [uploading, setUploading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const form = useForm({
    defaultValues: toFormValues(company),
    validators: {
      onSubmit: companySettingsSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        const patch = dirtyCompanyPatch(value, formApi.state.fieldMeta)
        const saved = await saveCompany(patch)
        // Remount via parent key — TanStack Form resets get clobbered by
        // stale defaultValues on the next isDirty/isSubmitting render.
        onCompanySaved(saved)
        toast.success("Company settings saved")
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Could not save company settings"
        )
      }
    },
  })

  const onPickLogo = () => {
    fileInputRef.current?.click()
  }

  const onLogoSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      toast.error("Use a JPEG, PNG, GIF, or WebP image")
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Logo must be 50 KB or smaller")
      return
    }

    setUploading(true)
    try {
      const saved = await uploadLogo(file)
      setLogoUrl(saved.logoUrl)
      onLogoSaved(saved)
      toast.success("Company logo updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload logo")
    } finally {
      setUploading(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.Subscribe
        selector={(state) => [state.values.name, state.isSubmitting] as const}
      >
        {([name, isSubmitting]) => {
          const initials = initialsFrom(name || company.name)
          const busy = uploading || isSubmitting
          return (
            <FieldSet>
              <FieldLegend>Company</FieldLegend>
              <FieldDescription>
                Identity for the active organization. Slug is fixed after
                create.
              </FieldDescription>
              <div className="mt-4 flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  id="company-logo"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="sr-only"
                  onChange={(event) => void onLogoSelected(event)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewOpen(true)}
                  aria-label="View company logo"
                  className="relative size-12 shrink-0 overflow-hidden p-0"
                >
                  <Avatar
                    size="lg"
                    className="size-12 rounded-none after:rounded-none"
                  >
                    {logoUrl ? (
                      <AvatarImage
                        src={logoUrl}
                        alt={name}
                        className="rounded-none"
                      />
                    ) : null}
                    <AvatarFallback className="rounded-none text-sm">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {name.trim() || company.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {company.slug}
                  </p>
                  {uploading ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Uploading…
                    </p>
                  ) : null}
                </div>
              </div>

              <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogContent className="sm:max-w-sm" showCloseButton>
                  <DialogHeader>
                    <DialogTitle>Company logo</DialogTitle>
                    <DialogDescription>
                      Hover the logo and click to upload · JPEG, PNG, GIF, or
                      WebP · max 50 KB
                    </DialogDescription>
                  </DialogHeader>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={onPickLogo}
                    aria-label={
                      logoUrl ? "Change company logo" : "Upload company logo"
                    }
                    className="group relative mx-auto aspect-square h-auto w-full max-w-64 overflow-hidden bg-muted p-0 hover:bg-muted"
                  >
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={name}
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
                        <BuildingsIcon className="size-10" weight="duotone" />
                        <span className="text-2xl font-medium">{initials}</span>
                      </span>
                    )}
                    <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <CameraIcon className="size-6" weight="bold" />
                      <span className="text-xs font-medium">
                        {uploading
                          ? "Uploading…"
                          : logoUrl
                            ? "Change logo"
                            : "Upload logo"}
                      </span>
                    </span>
                  </Button>
                </DialogContent>
              </Dialog>

              <FieldGroup className="mt-4">
                <form.Field name="name">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Field data-invalid={isInvalid || undefined}>
                        <FieldLabel htmlFor={field.name}>
                          Display name
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid || undefined}
                        />
                        {isInvalid ? (
                          <FieldError errors={field.state.meta.errors} />
                        ) : null}
                      </Field>
                    )
                  }}
                </form.Field>
                <Field>
                  <FieldLabel htmlFor="company-slug">Slug</FieldLabel>
                  <Input
                    id="company-slug"
                    name="slug"
                    value={company.slug}
                    readOnly
                    disabled
                  />
                  <FieldDescription>
                    Used in URLs and integrations. Contact support to change it.
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </FieldSet>
          )
        }}
      </form.Subscribe>

      <Separator />

      <FieldSet>
        <FieldLegend>Business details</FieldLegend>
        <FieldDescription>
          Legal and contact information shown on quotes and invoices.
        </FieldDescription>
        <FieldGroup className="mt-4">
          <form.Field name="legalName">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Legal name</FieldLabel>
                <form.Subscribe selector={(state) => state.values.name}>
                  {(companyName) => (
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      placeholder={companyName || company.name}
                    />
                  )}
                </form.Subscribe>
              </Field>
            )}
          </form.Field>
          <form.Field name="website">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={isInvalid || undefined}>
                  <FieldLabel htmlFor={field.name}>Website</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) =>
                      field.handleChange(event.target.value)
                    }
                    aria-invalid={isInvalid || undefined}
                  />
                  {isInvalid ? (
                    <FieldError errors={field.state.meta.errors} />
                  ) : null}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="phone">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Phone</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="tel"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="taxId">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Tax ID</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </Field>
            )}
          </form.Field>
        </FieldGroup>
      </FieldSet>

      <Separator />

      <FieldSet>
        <FieldLegend>Address</FieldLegend>
        <FieldDescription>
          Billing and registered address for the organization.
        </FieldDescription>
        <FieldGroup className="mt-4">
          <form.Field name="addressLine1">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Address line 1</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  autoComplete="address-line1"
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="addressLine2">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>
                  Address line 2{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  autoComplete="address-line2"
                />
              </Field>
            )}
          </form.Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="city">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>City</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) =>
                      field.handleChange(event.target.value)
                    }
                    autoComplete="address-level2"
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="state">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>State</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) =>
                      field.handleChange(event.target.value)
                    }
                    autoComplete="address-level1"
                  />
                </Field>
              )}
            </form.Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="zip">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>ZIP / postal code</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) =>
                      field.handleChange(event.target.value)
                    }
                    autoComplete="postal-code"
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="country">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>Country</FieldLabel>
                  <Select
                    items={[...COUNTRIES]}
                    value={field.state.value}
                    onValueChange={(value) => {
                      if (value) field.handleChange(value)
                    }}
                  >
                    <SelectTrigger id={field.name} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="start">
                      {COUNTRIES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </form.Field>
          </div>
        </FieldGroup>
      </FieldSet>

      <Separator />

      <form.Subscribe selector={(state) => state.values}>
        {(values) => {
          const displayName = values.name.trim() || company.name
          const brand = displayName.toUpperCase()
          const initials = initialsFrom(displayName)
          const addressLine = joinParts(
            [values.addressLine1, values.addressLine2],
            ", "
          )
          const cityState = joinParts([values.city, values.state], ", ")
          const countryZip = joinParts(
            [countryLabel(values.country), values.zip],
            " "
          )
          const website = displayWebsite(values.website)
          const phone = values.phone.trim()

          return (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold">Document Header</p>
              <div className="grid grid-cols-1 items-center gap-6 border border-foreground/80 px-5 py-6 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)] sm:gap-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt=""
                      className="size-9 shrink-0 object-contain"
                    />
                  ) : (
                    <span className="flex size-9 shrink-0 items-center justify-center bg-muted text-xs font-semibold text-muted-foreground">
                      {initials}
                    </span>
                  )}
                  <p className="truncate text-sm font-bold tracking-wide text-foreground uppercase">
                    {brand}
                  </p>
                </div>

                <div className="min-w-0 space-y-0.5 text-center text-xs leading-relaxed text-foreground">
                  <p className="font-medium">{displayName}</p>
                  {addressLine ? <p>{addressLine}</p> : null}
                  {cityState ? <p>{cityState}</p> : null}
                  {countryZip ? <p>{countryZip}</p> : null}
                  {!addressLine && !cityState && !countryZip ? (
                    <p className="text-muted-foreground">Add an address</p>
                  ) : null}
                </div>

                <div className="min-w-0 space-y-0.5 text-left text-xs leading-relaxed text-foreground sm:text-right">
                  {website ? <p className="truncate">{website}</p> : null}
                  {phone ? <p>{phone}</p> : null}
                  {!website && !phone ? (
                    <p className="text-muted-foreground">Add contact details</p>
                  ) : null}
                </div>
              </div>
            </div>
          )
        }}
      </form.Subscribe>

      <form.Subscribe
        selector={(state) =>
          [state.canSubmit, state.isSubmitting, state.isDirty] as const
        }
      >
        {([canSubmit, isSubmitting, isDirty]) => (
          <div className="flex items-center gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || !canSubmit || isSubmitting || uploading}
            >
              {isSubmitting ? "Saving…" : "Save changes"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={!isDirty || isSubmitting || uploading}
              onClick={() => form.reset()}
            >
              Reset
            </Button>
          </div>
        )}
      </form.Subscribe>
    </form>
  )
}
