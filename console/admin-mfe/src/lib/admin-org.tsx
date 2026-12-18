import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { toast } from "@workspace/shell-kit"

import { adminFetch, type OrgSummary } from "@/lib/admin-api"

const STORAGE_KEY = "admin-mfe:selected-org-id"

type AdminOrgContextValue = {
  orgs: OrgSummary[]
  orgId: string | null
  org: OrgSummary | null
  loading: boolean
  setOrgId: (orgId: string) => void
  refreshOrgs: () => Promise<void>
}

const AdminOrgContext = createContext<AdminOrgContextValue | null>(null)

function readStoredOrgId(): string | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value && value.trim() ? value.trim() : null
  } catch {
    return null
  }
}

function writeStoredOrgId(orgId: string) {
  try {
    localStorage.setItem(STORAGE_KEY, orgId)
  } catch {
    // ignore quota / private mode
  }
}

function pickDefaultOrgId(
  orgs: OrgSummary[],
  preferred: string | null
): string | null {
  if (preferred && orgs.some((org) => org.id === preferred)) {
    return preferred
  }
  // listOrgs returns newest-first; fall back to max createdAt if unordered.
  if (orgs.length === 0) return null
  const sorted = [...orgs].sort((a, b) => {
    const aTime = a.createdAt ? Date.parse(a.createdAt) : 0
    const bTime = b.createdAt ? Date.parse(b.createdAt) : 0
    return bTime - aTime
  })
  return sorted[0]?.id ?? null
}

export function AdminOrgProvider({ children }: { children: ReactNode }) {
  const [orgs, setOrgs] = useState<OrgSummary[]>([])
  const [orgId, setOrgIdState] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshOrgs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminFetch<{ items: OrgSummary[] }>("/admin/orgs")
      const items = data.items ?? []
      setOrgs(items)
      setOrgIdState((current) => {
        const preferred = current ?? readStoredOrgId()
        const next = pickDefaultOrgId(items, preferred)
        if (next) writeStoredOrgId(next)
        return next
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load orgs")
      setOrgs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshOrgs()
  }, [refreshOrgs])

  const setOrgId = useCallback((next: string) => {
    if (!next.trim()) return
    setOrgIdState(next)
    writeStoredOrgId(next)
  }, [])

  const value = useMemo<AdminOrgContextValue>(() => {
    const org = orgs.find((item) => item.id === orgId) ?? null
    return {
      orgs,
      orgId,
      org,
      loading,
      setOrgId,
      refreshOrgs,
    }
  }, [orgs, orgId, loading, setOrgId, refreshOrgs])

  return (
    <AdminOrgContext.Provider value={value}>
      {children}
    </AdminOrgContext.Provider>
  )
}

export function useAdminOrg(): AdminOrgContextValue {
  const ctx = useContext(AdminOrgContext)
  if (!ctx) {
    throw new Error("useAdminOrg must be used within AdminOrgProvider")
  }
  return ctx
}
