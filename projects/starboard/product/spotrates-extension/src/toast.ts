import { toast } from "sonner"

export function toastError(message: string) {
  toast.error(message, { id: message })
}

export function toastCaught(caught: unknown, fallback: string) {
  if (caught instanceof Error && isUserError(caught.message)) {
    toastError(caught.message)
    return
  }

  toastError(fallback)
}

export function toastInvalidSubmit(formApi: { state: { fieldMeta: object } }) {
  const messages = new Set<string>()

  for (const meta of Object.values(formApi.state.fieldMeta)) {
    if (!meta || typeof meta !== "object" || !("errors" in meta)) {
      continue
    }

    const errors = Array.isArray(meta.errors) ? meta.errors : []
    for (const error of errors) {
      const message = fieldErrorMessage(error)
      if (message) {
        messages.add(message)
      }
    }
  }

  for (const message of messages) {
    toastError(message)
  }
}

function isUserError(message: string) {
  const text = message.trim()
  return (
    text.length > 0 &&
    text !== "Failed to fetch" &&
    text !== "NetworkError when attempting to fetch resource." &&
    text !== "Load failed" &&
    !text.startsWith("Unknown carrier:")
  )
}

function fieldErrorMessage(error: unknown): string | null {
  if (typeof error === "string" && error.trim()) {
    return error
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message
  }

  return null
}
