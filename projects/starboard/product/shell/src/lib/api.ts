import { apiRequest } from "@workspace/api-client"

/** Same-origin fetch through the shell Vite → gateway proxy. */
export function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  return apiRequest<T>(path, init)
}
