import { BuildingsIcon, CameraIcon } from "@phosphor-icons/react"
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
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Separator } from "@workspace/ui/components/separator"
import { useRef, useState, type ChangeEvent } from "react"

import { initialsFrom, validateImageUpload } from "@/lib/image-upload"

export function CompanyLogoField({
  name,
  slug,
  fallbackName,
  logoUrl,
  uploading,
  busy,
  onUpload,
}: {
  name: string
  slug: string
  fallbackName: string
  logoUrl: string | null
  uploading: boolean
  busy: boolean
  onUpload: (file: File) => Promise<void>
}) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const initials = initialsFrom(name || fallbackName)

  const onLogoSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!validateImageUpload(file, "Logo must be 50 KB or smaller")) return
    try {
      await onUpload(file)
      toast.success("Company logo updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload logo")
    }
  }

  return (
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
        <Avatar size="lg" className="size-12 rounded-none after:rounded-none">
          {logoUrl ? (
            <AvatarImage src={logoUrl} alt={name} className="rounded-none" />
          ) : null}
          <AvatarFallback className="rounded-none text-sm">
            {initials}
          </AvatarFallback>
        </Avatar>
      </Button>
      <ItemContent className="min-w-0 flex-1">
        <ItemTitle className="text-sm">{name.trim() || fallbackName}</ItemTitle>
        <ItemDescription className="truncate">{slug}</ItemDescription>
        {uploading ? <ItemDescription>Uploading…</ItemDescription> : null}
      </ItemContent>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="gap-0 p-0 sm:max-w-sm" showCloseButton>
          <DialogHeader className="p-4">
            <DialogTitle>Company logo</DialogTitle>
            <DialogDescription>
              Hover the logo and click to upload.
            </DialogDescription>
            <DialogDescription>
              JPEG, PNG, GIF, or WebP. 50 KB maximum.
            </DialogDescription>
          </DialogHeader>
          <Separator />
          <div className="p-4">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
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
              <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 text-white opacity-100 transition-opacity group-focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100">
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
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
