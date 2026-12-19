import { useForm } from "@tanstack/react-form"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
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
import { Separator } from "@workspace/ui/components/separator"
import { useState } from "react"

import {
  CompanyDocumentHeader,
  COMPANY_COUNTRIES,
} from "@/components/company-document-header"
import { CompanyLogoField } from "@/components/company-logo-field"
import { useCompanyMutations } from "@/hooks/use-settings-queries"
import type { CompanyResponse } from "@/lib/settings-api"
import { dirtyCompanyPatch, toCompanyFormValues } from "@/lib/settings-form"
import { companySettingsSchema } from "@/lib/settings-schemas"

export function CompanyForm({
  company,
  orgId,
  onCompanySaved,
}: {
  company: CompanyResponse
  orgId: string
  onCompanySaved: (company: CompanyResponse) => void
}) {
  const mutations = useCompanyMutations(orgId)
  const [logoUrl, setLogoUrl] = useState<string | null>(company.logoUrl)

  const form = useForm({
    defaultValues: toCompanyFormValues(company),
    validators: {
      onSubmit: companySettingsSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        const patch = dirtyCompanyPatch(value, formApi.state.fieldMeta)
        const saved = await mutations.save.mutateAsync(patch)
        onCompanySaved(saved)
        toast.success("Company settings saved")
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Could not save company settings"
        )
      }
    },
  })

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
          const uploading = mutations.logo.isPending
          const busy = uploading || isSubmitting
          return (
            <FieldSet>
              <FieldLegend>Company</FieldLegend>
              <FieldDescription>
                Identity for the active organization. Slug is fixed after
                create.
              </FieldDescription>
              <CompanyLogoField
                name={name}
                slug={company.slug}
                fallbackName={company.name}
                logoUrl={logoUrl}
                uploading={uploading}
                busy={busy}
                onUpload={async (file) => {
                  const saved = await mutations.logo.mutateAsync(file)
                  setLogoUrl(saved.logoUrl)
                }}
              />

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
                    onChange={(event) => field.handleChange(event.target.value)}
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
                    onChange={(event) => field.handleChange(event.target.value)}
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
                    onChange={(event) => field.handleChange(event.target.value)}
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
                  <FieldLabel htmlFor={field.name}>
                    ZIP / postal code
                  </FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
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
                    items={[...COMPANY_COUNTRIES]}
                    value={field.state.value}
                    onValueChange={(value) => {
                      if (value) field.handleChange(value)
                    }}
                  >
                    <SelectTrigger id={field.name} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="start">
                      {COMPANY_COUNTRIES.map((item) => (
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
        {(values) => (
          <CompanyDocumentHeader
            values={values}
            fallbackName={company.name}
            logoUrl={logoUrl}
          />
        )}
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
              disabled={
                !isDirty ||
                !canSubmit ||
                isSubmitting ||
                mutations.logo.isPending
              }
            >
              {isSubmitting ? "Saving…" : "Save changes"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={!isDirty || isSubmitting || mutations.logo.isPending}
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
