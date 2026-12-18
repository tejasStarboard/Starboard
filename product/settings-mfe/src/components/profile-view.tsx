import { CameraIcon } from "@phosphor-icons/react"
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Separator } from "@workspace/ui/components/separator"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Switch } from "@workspace/ui/components/switch"
import { useEffect, useRef, useState, type ChangeEvent } from "react"

import {
  profilePreferencesPatchSchema,
  profilePreferencesSchema,
  type ProfilePreferences,
  type ProfilePreferencesPatch,
} from "@/lib/settings-schemas"

type ProfileResponse = {
  id: string
  email: string
  name: string
  timezone: string
  weekStartsOn: "monday" | "sunday"
  notifyQuotes: boolean
  notifyTeam: boolean
  notifyProduct: boolean
  imageKey: string | null
  imageUrl: string | null
}

const MAX_IMAGE_BYTES = 50 * 1024
const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
])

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

function initialsFrom(name: string, email: string) {
  const source = name.trim() || email.split("@")[0] || email
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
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

function dirtyProfilePatch(
  values: ProfilePreferences,
  fieldMeta: Record<string, { isDirty?: boolean } | undefined>
): ProfilePreferencesPatch {
  const patch: ProfilePreferencesPatch = {}
  for (const key of Object.keys(values) as Array<keyof ProfilePreferences>) {
    if (fieldMeta[key]?.isDirty) {
      Object.assign(patch, { [key]: values[key] })
    }
  }
  return profilePreferencesPatchSchema.parse(patch)
}

async function fetchProfile(): Promise<ProfileResponse> {
  const res = await fetch("/api/v1/settings/profile", {
    credentials: "include",
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Failed to load profile (${res.status})`)
  }
  return (await res.json()) as ProfileResponse
}

async function saveProfile(
  patch: ProfilePreferencesPatch
): Promise<ProfileResponse> {
  const res = await fetch("/api/v1/settings/profile", {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Failed to save profile (${res.status})`)
  }
  return (await res.json()) as ProfileResponse
}

async function uploadAvatar(file: File): Promise<ProfileResponse> {
  const form = new FormData()
  form.set("file", file)
  const res = await fetch("/api/v1/settings/profile/avatar", {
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
  return (await res.json()) as ProfileResponse
}

export function ProfileView() {
  const { session, isPending } = useSession()
  const [profile, setProfile] = useState<ProfileResponse | null | undefined>(
    undefined
  )
  const [formKey, setFormKey] = useState(0)

  useEffect(() => {
    if (!session?.user) {
      setProfile(null)
      return
    }

    let cancelled = false
    setProfile(undefined)

    void fetchProfile()
      .then((item) => {
        if (cancelled) return
        setProfile(item)
        setFormKey(0)
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setProfile(null)
          toast.error(err.message)
        }
      })

    return () => {
      cancelled = true
    }
  }, [session?.user?.id])

  if (isPending || profile === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16" />
        <Skeleton className="h-40" />
        <Skeleton className="h-32" />
      </div>
    )
  }

  if (!session?.user || !profile) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>Sign in required</EmptyTitle>
          <EmptyDescription>
            Sign in to manage your profile and notification defaults.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <ProfileForm
      key={`${profile.id}:${formKey}`}
      profile={profile}
      onProfileSaved={(saved) => {
        setProfile(saved)
        setFormKey((value) => value + 1)
      }}
      onAvatarSaved={(saved) => {
        setProfile((prev) =>
          prev
            ? { ...prev, imageKey: saved.imageKey, imageUrl: saved.imageUrl }
            : saved
        )
      }}
    />
  )
}

function ProfileForm({
  profile,
  onProfileSaved,
  onAvatarSaved,
}: {
  profile: ProfileResponse
  onProfileSaved: (profile: ProfileResponse) => void
  onAvatarSaved: (profile: ProfileResponse) => void
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(profile.imageUrl)
  const [uploading, setUploading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const email = profile.email

  const form = useForm({
    defaultValues: toFormValues(profile),
    validators: {
      onSubmit: profilePreferencesSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        const patch = dirtyProfilePatch(value, formApi.state.fieldMeta)
        const saved = await saveProfile(patch)
        // Remount via parent key — TanStack Form resets get clobbered by
        // stale defaultValues on the next isDirty/isSubmitting render.
        onProfileSaved(saved)
        toast.success("Profile preferences saved")
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Could not save profile"
        )
      }
    },
  })

  const onPickImage = () => {
    fileInputRef.current?.click()
  }

  const onImageSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      toast.error("Use a JPEG, PNG, GIF, or WebP image")
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be 50 KB or smaller")
      return
    }

    setUploading(true)
    try {
      const saved = await uploadAvatar(file)
      setImageUrl(saved.imageUrl)
      onAvatarSaved(saved)
      toast.success("Profile photo updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload image")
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
          const initials = initialsFrom(name, email)
          const busy = uploading || isSubmitting
          return (
            <FieldSet>
              <FieldLegend>Account</FieldLegend>
              <FieldDescription>
                How you appear across Starboard
              </FieldDescription>
              <div className="mt-4 flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  id="profile-image"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="sr-only"
                  onChange={(event) => void onImageSelected(event)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewOpen(true)}
                  aria-label="View profile photo"
                  className="relative size-12 shrink-0 overflow-hidden p-0"
                >
                  <Avatar
                    size="lg"
                    className="size-12 rounded-none after:rounded-none"
                  >
                    {imageUrl ? (
                      <AvatarImage
                        src={imageUrl}
                        alt={name.trim() || email}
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
                    {name.trim() || email}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {email}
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
                    <DialogTitle>Profile photo</DialogTitle>
                    <DialogDescription>
                      Click to upload (JPEG, PNG, GIF, or WebP) · max 50 KB
                    </DialogDescription>
                  </DialogHeader>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={onPickImage}
                    aria-label={
                      imageUrl ? "Change profile photo" : "Upload profile photo"
                    }
                    className="group relative mx-auto aspect-square h-auto w-full max-w-64 overflow-hidden bg-muted p-0 hover:bg-muted"
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={name.trim() || email}
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-4xl font-medium text-muted-foreground">
                        {initials}
                      </span>
                    )}
                    <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <CameraIcon className="size-6" weight="bold" />
                      <span className="text-xs font-medium">
                        {uploading
                          ? "Uploading…"
                          : imageUrl
                            ? "Change photo"
                            : "Upload photo"}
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
