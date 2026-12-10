import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { useAuth } from "./context"

type PermissionsContextValue = {
  permissions: string[]
  version: number | null
  isPending: boolean
  error: string | null
  refresh: () => Promise<void>
  hasPermission: (permission: string) => boolean
}

const PermissionsContext = createContext<PermissionsContextValue | null>(null)

type CachedSnapshot = {
  etag: string
  permissions: string[]
  version: number
}

function storageKey(orgId: string, memberId: string | null): string {
  return `starboard:perms:${orgId}:${memberId ?? ""}`
}

function readStored(
  orgId: string,
  memberId: string | null
): CachedSnapshot | null {
  try {
    const raw = sessionStorage.getItem(storageKey(orgId, memberId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedSnapshot
    if (
      !parsed ||
      typeof parsed.etag !== "string" ||
      !Array.isArray(parsed.permissions) ||
      typeof parsed.version !== "number"
    ) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeStored(
  orgId: string,
  memberId: string | null,
  snapshot: CachedSnapshot
): void {
  try {
    sessionStorage.setItem(
      storageKey(orgId, memberId),
      JSON.stringify(snapshot)
    )
  } catch {
    // sessionStorage may be unavailable (private mode quota) — memory still works.
  }
}

type FetchResult =
  | { status: "ok"; permissions: string[]; version: number; etag: string }
  | { status: "not-modified" }
  | { status: "empty" }

async function fetchPermissions(etag: string | null): Promise<FetchResult> {
  const headers = new Headers()
  if (etag) headers.set("If-None-Match", etag)

  const res = await fetch("/session/permissions", {
    credentials: "include",
    headers,
  })

  if (res.status === 304) {
    return { status: "not-modified" }
  }

  if (!res.ok) {
    throw new Error("Failed to load permissions")
  }

  const body = (await res.json()) as {
    permissions?: string[]
    version?: number
  }
  const permissions = body.permissions ?? []
  const version = typeof body.version === "number" ? body.version : 0
  const nextEtag = res.headers.get("ETag") ?? `"anon:${version}"`

  if (permissions.length === 0 && version === 0 && !res.headers.get("ETag")) {
    return { status: "empty" }
  }

  return {
    status: "ok",
    permissions,
    version,
    etag: nextEtag,
  }
}

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const { session, isPending: authPending } = useAuth()
  const [permissions, setPermissions] = useState<string[]>([])
  const [version, setVersion] = useState<number | null>(null)
  const [etag, setEtag] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const etagRef = useRef<string | null>(null)

  useEffect(() => {
    etagRef.current = etag
  }, [etag])

  const load = useCallback(
    async (opts?: { soft?: boolean }) => {
      if (session?.isSuperAdmin) {
        setPermissions([])
        setVersion(0)
        setEtag('"sa:*"')
        setError(null)
        setIsPending(false)
        return
      }

      if (!session?.activeOrganizationId) {
        setPermissions([])
        setVersion(null)
        setEtag(null)
        setError(null)
        setIsPending(false)
        return
      }

      const orgId = session.activeOrganizationId
      const memberId = session.memberId
      const stored = readStored(orgId, memberId)

      // Soft revalidate: keep showing cached grants while we check ETag.
      if (!opts?.soft) {
        if (stored) {
          setPermissions(stored.permissions)
          setVersion(stored.version)
          setEtag(stored.etag)
        }
        setIsPending(true)
      }

      try {
        const result = await fetchPermissions(
          etagRef.current ?? stored?.etag ?? null
        )

        if (result.status === "not-modified") {
          if (stored && !etagRef.current) {
            setPermissions(stored.permissions)
            setVersion(stored.version)
            setEtag(stored.etag)
          }
          setError(null)
          return
        }

        if (result.status === "empty") {
          setPermissions([])
          setVersion(0)
          setEtag(null)
          setError(null)
          return
        }

        setPermissions(result.permissions)
        setVersion(result.version)
        setEtag(result.etag)
        writeStored(orgId, memberId, {
          etag: result.etag,
          permissions: result.permissions,
          version: result.version,
        })
        setError(null)
      } catch (err) {
        if (!stored) {
          setPermissions([])
          setVersion(null)
          setEtag(null)
        }
        setError(
          err instanceof Error ? err.message : "Failed to load permissions"
        )
      } finally {
        setIsPending(false)
      }
    },
    [
      session?.isSuperAdmin,
      session?.activeOrganizationId,
      session?.memberId,
    ]
  )

  useEffect(() => {
    if (authPending) return
    void load()
  }, [authPending, load])

  useEffect(() => {
    if (authPending || !session?.activeOrganizationId || session.isSuperAdmin) {
      return
    }

    const onFocus = () => {
      void load({ soft: true })
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void load({ soft: true })
      }
    }

    window.addEventListener("focus", onFocus)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      window.removeEventListener("focus", onFocus)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [
    authPending,
    load,
    session?.activeOrganizationId,
    session?.isSuperAdmin,
  ])

  const value = useMemo<PermissionsContextValue>(
    () => ({
      permissions,
      version,
      isPending: authPending || isPending,
      error,
      refresh: () => load(),
      hasPermission: (permission: string) =>
        session?.isSuperAdmin ? true : permissions.includes(permission),
    }),
    [
      permissions,
      version,
      authPending,
      isPending,
      error,
      load,
      session?.isSuperAdmin,
    ]
  )

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  )
}

export function usePermissions(): PermissionsContextValue {
  const ctx = useContext(PermissionsContext)
  if (!ctx) {
    throw new Error("usePermissions must be used within PermissionsProvider")
  }
  return ctx
}
