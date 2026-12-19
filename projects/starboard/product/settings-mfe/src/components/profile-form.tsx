import { useForm } from "@tanstack/react-form"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldContent,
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
import { Switch } from "@workspace/ui/components/switch"
import { useState } from "react"

import { ProfilePhotoField } from "@/components/profile-photo-field"
import { useProfileMutations } from "@/hooks/use-settings-queries"
import type { ProfileResponse } from "@/lib/settings-api"
import { dirtyProfilePatch } from "@/lib/settings-form"
import {
  profilePreferencesSchema,
  type ProfilePreferences,
} from "@/lib/settings-schemas"

const TIMEZONES = [
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "Eastern Time (US)" },
  { value: "America/Chicago", label: "Central Time (US)" },
  { value: "America/Denver", label: "Mountain Time (US)" },
  { value: "America/Los_Angeles", label: "Pacific Time (US)" },
  { value: "Europe/London", label: "London" },
  { value: "Europe/Amsterdam", label: "Amsterdam" },
  { value: "Asia/Singapore", label: "Singapore" },
  { value: "Asia/Kolkata", label: "India Standard Time" },
] as const

const WEEK_STARTS = [
  { value: "monday", label: "Monday" },
  { value: "sunday", label: "Sunday" },
] as const

function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

function defaultPreferences(name = ""): ProfilePreferences {
  const timezone = detectTimezone()
  const known = TIMEZONES.some((item) => item.value === timezone)
  return {
    name,
    timezone: known ? timezone : "UTC",
    weekStartsOn: "monday",
    notifyQuotes: true,
    notifyTeam: true,
    notifyProduct: false,
  }
}

function toFormValues(profile: ProfileResponse): ProfilePreferences {
  return {
    name: profile.name,
    timezone: profile.timezone || defaultPreferences().timezone,
    weekStartsOn: profile.weekStartsOn,
    notifyQuotes: profile.notifyQuotes,
    notifyTeam: profile.notifyTeam,
    notifyProduct: profile.notifyProduct,
  }
}

export function ProfileForm({
  profile,
  userId,
  onProfileSaved,
}: {
  profile: ProfileResponse
  userId: string
  onProfileSaved: (profile: ProfileResponse) => void
}) {
  const mutations = useProfileMutations(userId)
  const [imageUrl, setImageUrl] = useState<string | null>(profile.imageUrl)
  const email = profile.email

  const form = useForm({
    defaultValues: toFormValues(profile),
    validators: {
      onSubmit: profilePreferencesSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        const patch = dirtyProfilePatch(value, formApi.state.fieldMeta)
        const saved = await mutations.save.mutateAsync(patch)
        onProfileSaved(saved)
        toast.success("Profile preferences saved")
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Could not save profile"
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
          const uploading = mutations.avatar.isPending
          const busy = uploading || isSubmitting
          return (
            <FieldSet>
              <FieldLegend>Account</FieldLegend>
              <FieldDescription>
                How you appear across Starboard
              </FieldDescription>
              <ProfilePhotoField
                name={name}
                email={email}
                imageUrl={imageUrl}
                uploading={uploading}
                busy={busy}
                onUpload={async (file) => {
                  const saved = await mutations.avatar.mutateAsync(file)
                  setImageUrl(saved.imageUrl)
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
                          autoComplete="name"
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
                  <FieldLabel htmlFor="profile-email">Email</FieldLabel>
                  <Input
                    id="profile-email"
                    name="email"
                    type="email"
                    value={email}
                    readOnly
                    disabled
                  />
                  <FieldDescription>
                    Contact support to change the email on this account.
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </FieldSet>
          )
        }}
      </form.Subscribe>

      <Separator />

      <FieldSet>
        <FieldLegend>Preferences</FieldLegend>
        <FieldDescription>
          Defaults used for dates, calendars, and workspace timing.
        </FieldDescription>
        <FieldGroup className="mt-4">
          <form.Field name="timezone">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Timezone</FieldLabel>
                <Select
                  items={[...TIMEZONES]}
                  value={field.state.value}
                  onValueChange={(value) => {
                    if (value) field.handleChange(value)
                  }}
                >
                  <SelectTrigger id={field.name} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    {TIMEZONES.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
          <form.Field name="weekStartsOn">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Week starts on</FieldLabel>
                <Select
                  items={[...WEEK_STARTS]}
                  value={field.state.value}
                  onValueChange={(value) => {
                    if (value === "monday" || value === "sunday") {
                      field.handleChange(value)
                    }
                  }}
                >
                  <SelectTrigger id={field.name} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    {WEEK_STARTS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
        </FieldGroup>
      </FieldSet>

      <Separator />

      <FieldSet>
        <FieldLegend>Notifications</FieldLegend>
        <FieldDescription>
          Choose which email alerts you want by default.
        </FieldDescription>
        <FieldGroup className="mt-4">
          <form.Field name="notifyQuotes">
            {(field) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Quote activity</FieldLabel>
                  <FieldDescription>
                    Updates when quotes are shared, accepted, or need attention.
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id={field.name}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="notifyTeam">
            {(field) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Team activity</FieldLabel>
                  <FieldDescription>
                    Invites, role changes, and mentions in your organization.
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id={field.name}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="notifyProduct">
            {(field) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={field.name}>Product updates</FieldLabel>
                  <FieldDescription>
                    Occasional notes about new features and improvements.
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id={field.name}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                />
              </Field>
            )}
          </form.Field>
        </FieldGroup>
      </FieldSet>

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
                mutations.avatar.isPending
              }
            >
              {isSubmitting ? "Saving…" : "Save changes"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={!isDirty || isSubmitting || mutations.avatar.isPending}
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
