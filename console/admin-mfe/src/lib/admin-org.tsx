import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useAdminOrgs, type AdminOrgSummary } from "@workspace/auth/react"
import { useQueryErrorToast } from "@workspace/shell-kit"

const STORAGE_KEY = "admin-mfe:selected-org-id"

export type OrgSummary = AdminOrgSummary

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
  if (orgs.length === 0) return null
  const sorted = [...orgs].sort((a, b) => {
    const aTime = a.createdAt ? Date.parse(a.createdAt) : 0
    const bTime = b.createdAt ? Date.parse(b.createdAt) : 0
    return bTime - aTime
  })
  return sorted[0]?.id ?? null
}

export function AdminOrgProvider({ children }: { children: ReactNode }) {
  const query = useAdminOrgs()
  const orgs = query.data ?? []
  const [orgId, setOrgIdState] = useState<string | null>(null)

  useQueryErrorToast(query.error)

  useEffect(() => {
    if (!query.data) return
    setOrgIdState((current) => {
      const preferred = current ?? readStoredOrgId()
      const next = pickDefaultOrgId(query.data, preferred)
      if (next) writeStoredOrgId(next)
      return next
    })
  }, [query.data])

  const setOrgId = useCallback((next: string) => {
    if (!next.trim()) return
    setOrgIdState(next)
    writeStoredOrgId(next)
  }, [])

  const refreshOrgs = useCallback(async () => {
    await query.refetch()
  }, [query])

  const value = useMemo<AdminOrgContextValue>(() => {
    const org = orgs.find((item) => item.id === orgId) ?? null
    return {
      orgs,
      orgId,
      org,
      loading: query.isPending,
      setOrgId,
      refreshOrgs,
    }
  }, [orgs, orgId, query.isPending, setOrgId, refreshOrgs])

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
