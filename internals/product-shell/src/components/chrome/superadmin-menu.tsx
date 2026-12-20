import { CaretDownIcon } from "@phosphor-icons/react"
import { useAuth } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useCallback, useMemo, useState } from "react"

import { apiFetch } from "@/lib/api"

type OrgItem = { id: string; name: string; slug: string }
type MemberItem = {
  memberId: string
  userId: string
  roleKey: string
  roleName: string
  email: string | null
  name: string | null
}

export function SuperadminMenu() {
  const { session, refresh } = useAuth()
  const [orgOpen, setOrgOpen] = useState(false)
  const [impersonateOpen, setImpersonateOpen] = useState(false)
  const [orgs, setOrgs] = useState<OrgItem[]>([])
  const [members, setMembers] = useState<MemberItem[]>([])
  const [orgQuery, setOrgQuery] = useState("")
  const [memberQuery, setMemberQuery] = useState("")
  const [busy, setBusy] = useState(false)
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null)

  const loadOrgs = useCallback(async () => {
    const data = await apiFetch<{ items: OrgItem[] }>("/api/v1/admin/orgs")
    setOrgs(data.items)
  }, [])

  const openSwitchOrg = async () => {
    try {
      await loadOrgs()
      setOrgQuery("")
      setOrgOpen(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load orgs")
    }
  }

  const openImpersonate = async () => {
    try {
      await loadOrgs()
      setSelectedOrgId(session?.activeOrganizationId ?? null)
      setMembers([])
      setMemberQuery("")
      if (session?.activeOrganizationId) {
        const data = await apiFetch<{ items: MemberItem[] }>(
          `/api/v1/admin/orgs/${session.activeOrganizationId}/members`
        )
        setMembers(data.items)
      }
      setImpersonateOpen(true)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to open impersonate"
      )
    }
  }

  const switchOrg = async (organizationId: string) => {
    setBusy(true)
    try {
      await apiFetch("/session/active-organization", {
        method: "POST",
        body: JSON.stringify({ organizationId }),
      })
      await refresh()
      setOrgOpen(false)
      toast.success("Organization switched")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Switch failed")
    } finally {
      setBusy(false)
    }
  }

  const loadMembersForOrg = async (organizationId: string) => {
    setSelectedOrgId(organizationId)
    setBusy(true)
    try {
      const data = await apiFetch<{ items: MemberItem[] }>(
        `/api/v1/admin/orgs/${organizationId}/members`
      )
      setMembers(data.items)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load members")
    } finally {
      setBusy(false)
    }
  }

  const impersonate = async (member: MemberItem) => {
    if (!selectedOrgId) return
    setBusy(true)
    try {
      await apiFetch("/api/v1/admin/impersonate", {
        method: "POST",
        body: JSON.stringify({
          organizationId: selectedOrgId,
          memberId: member.memberId,
        }),
      })
      await refresh()
      setImpersonateOpen(false)
      toast.success(`Impersonating ${member.email ?? member.userId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Impersonate failed")
    } finally {
      setBusy(false)
    }
  }

  const stopImpersonating = async () => {
    setBusy(true)
    try {
      await apiFetch("/api/v1/admin/impersonate/stop", { method: "POST" })
      await refresh()
      toast.success("Stopped impersonating")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Stop failed")
    } finally {
      setBusy(false)
    }
  }

  const filteredOrgs = useMemo(() => {
    const q = orgQuery.trim().toLowerCase()
    if (!q) return orgs
    return orgs.filter(
      (o) =>
        o.name.toLowerCase().includes(q) || o.slug.toLowerCase().includes(q)
    )
  }, [orgs, orgQuery])

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase()
    if (!q) return members
    return members.filter((m) => {
      const hay = `${m.email ?? ""} ${m.name ?? ""} ${m.userId} ${m.roleKey}`
      return hay.toLowerCase().includes(q)
    })
  }, [members, memberQuery])

  const status = session?.impersonating
    ? `Impersonating ${session.user.email}`
    : session?.activeOrganizationId
      ? `Org ${session.activeOrganizationId.slice(0, 8)}…`
      : "No org"

  return (
    <>
      <Badge
        variant={session?.impersonating ? "destructive" : "outline"}
        className="hidden text-xs sm:inline-flex"
      >
        {status}
      </Badge>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
            />
          }
        >
          Admin
          <CaretDownIcon className="size-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Platform admin</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => void openSwitchOrg()}>
              Switch organization
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void openImpersonate()}>
              Impersonate member
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                window.open(
                  "http://localhost:5108/",
                  "_blank",
                  "noopener,noreferrer"
                )
              }}
            >
              Open console
            </DropdownMenuItem>
            {session?.impersonating ? (
              <DropdownMenuItem
                disabled={busy}
                onClick={() => void stopImpersonating()}
              >
                Stop impersonating
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={orgOpen} onOpenChange={setOrgOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Switch organization</DialogTitle>
            <DialogDescription>
              Select any organization. Membership is not required.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Search…"
            value={orgQuery}
            onChange={(e) => setOrgQuery(e.target.value)}
          />
          <ul className="max-h-64 space-y-1 overflow-auto">
            {filteredOrgs.map((org) => (
              <li key={org.id}>
                <Button
                  variant="ghost"
                  className="h-auto w-full justify-start px-2 py-2"
                  disabled={busy}
                  onClick={() => void switchOrg(org.id)}
                >
                  <span className="flex flex-col items-start text-left">
                    <span className="text-sm font-medium">{org.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {org.slug}
                    </span>
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog open={impersonateOpen} onOpenChange={setImpersonateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Impersonate member</DialogTitle>
            <DialogDescription>
              Pick an organization, then a member to act as.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Field>
              <FieldLabel htmlFor="admin-org-filter">Organization</FieldLabel>
              <Input
                id="admin-org-filter"
                placeholder="Filter orgs…"
                value={orgQuery}
                onChange={(e) => setOrgQuery(e.target.value)}
              />
              <ul className="max-h-28 space-y-1 overflow-auto">
                {filteredOrgs.map((org) => (
                  <li key={org.id}>
                    <Button
                      variant={selectedOrgId === org.id ? "secondary" : "ghost"}
                      size="sm"
                      className="w-full justify-start"
                      disabled={busy}
                      onClick={() => void loadMembersForOrg(org.id)}
                    >
                      {org.name}
                    </Button>
                  </li>
                ))}
              </ul>
            </Field>
            {selectedOrgId ? (
              <Field>
                <FieldLabel htmlFor="admin-member-filter">Member</FieldLabel>
                <Input
                  id="admin-member-filter"
                  placeholder="Filter members…"
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                />
                <ul className="max-h-40 space-y-1 overflow-auto">
                  {filteredMembers.map((member) => (
                    <li key={member.memberId}>
                      <Button
                        variant="ghost"
                        className="h-auto w-full justify-start px-2 py-2"
                        disabled={busy}
                        onClick={() => void impersonate(member)}
                      >
                        <span className="flex flex-col items-start text-left">
                          <span className="text-sm font-medium">
                            {member.name || member.email || member.userId}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {member.email} · {member.roleName}
                          </span>
                        </span>
                      </Button>
                    </li>
                  ))}
                </ul>
              </Field>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
