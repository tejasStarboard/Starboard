import { toast } from "@workspace/shell-kit"

export const MAX_IMAGE_BYTES = 50 * 1024
export const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
])

export function validateImageUpload(
  file: File,
  sizeMessage: string
): boolean {
  if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
    toast.error("Use a JPEG, PNG, GIF, or WebP image")
    return false
  }
  if (file.size > MAX_IMAGE_BYTES) {
    toast.error(sizeMessage)
    return false
  }
  return true
}

export function initialsFrom(name: string, fallback = "") {
  const source = name.trim() || fallback
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase()
  }
  return (parts[0] ?? source).slice(0, 2).toUpperCase() || "?"
}
