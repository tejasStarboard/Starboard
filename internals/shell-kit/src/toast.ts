/** Payload remotes (and shell) send; the shell host renders them as toasts. */
export type ToastPayload = {
  type?: "success" | "error" | "info" | "warning" | "loading"
  title?: string
  description: string
  timeout?: number
}

export type ToastHost = {
  show: (payload: ToastPayload) => string | void
}

type ToastManagerLike = {
  add: (options: {
    type?: string
    title?: string
    description?: string
    timeout?: number
    priority?: "low" | "high"
  }) => string
}

let host: ToastHost | null = null
const queue: ToastPayload[] = []

/**
 * Shell (or a standalone remote) registers the UI toast manager once.
 * Later calls replace the host and flush any queued messages.
 */
export function provideToastHost(next: ToastHost) {
  host = next
  if (queue.length === 0) return
  const pending = queue.splice(0, queue.length)
  for (const payload of pending) {
    next.show(payload)
  }
}

/** Bind a Base UI / `@workspace/ui` toast manager as the host. */
export function provideToastHostFromManager(manager: ToastManagerLike) {
  provideToastHost({
    show: (payload) =>
      manager.add({
        type: payload.type,
        title: payload.title,
        description: payload.description,
        timeout: payload.timeout,
        priority: payload.type === "error" ? "high" : "low",
      }),
  })
}

function show(payload: ToastPayload) {
  if (!host) {
    queue.push(payload)
    return
  }
  return host.show(payload)
}

/**
 * Imperative toast API shared across shell + remotes via Module Federation.
 * Prefer this over local error state / inline Alert banners for operational errors.
 */
export const toast = {
  show,
  success(description: string, title = "Success") {
    return show({ type: "success", title, description })
  },
  error(description: string, title = "Error") {
    return show({ type: "error", title, description })
  },
  info(description: string, title?: string) {
    return show({ type: "info", title, description })
  },
  warning(description: string, title = "Warning") {
    return show({ type: "warning", title, description })
  },
}
