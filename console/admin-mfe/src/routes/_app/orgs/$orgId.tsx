import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute, Link } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useCallback, useEffect, useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import {
  adminFetch,
  type InviteRow,
  type MemberRow,
  type OrgDetail,
} from "@/lib/admin-api"
import { useAdminOrg } from "@/lib/admin-org"

export const Route = createFileRoute("/_app/orgs/$orgId")({
  component: OrgDetailPage,
})

type Tab = "members" | "invites" | "billing" | "keys" | "webhooks"

const memberHelper = createColumnHelper<DataTableFeatures, MemberRow>()
const inviteHelper = createColumnHelper<DataTableFeatures, InviteRow>()

function createMemberColumns(
  busy: string | null,
  onImpersonate: (memberId: string) => void
) {
  return memberHelper.columns([
    memberHelper.accessor((row) => row.email ?? row.userId, {
      id: "identity",
      header: "Member",
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.email ?? row.original.userId}
        </span>
      ),
    }),
    memberHelper.accessor("roleName", {
      header: "Role",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.roleName}{" "}
          <span className="font-mono text-xs">({row.original.roleKey})</span>
        </span>
      ),
    }),
    memberHelper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy === row.original.memberId}
            onClick={() => onImpersonate(row.original.memberId)}
          >
            {busy === row.original.memberId ? "…" : "Impersonate"}
          </Button>
        </div>
      ),
    }),
  ])
}

const inviteColumns = inviteHelper.columns([
  inviteHelper.accessor("email", {
    header: "Email",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.email}</span>
    ),
  }),
  inviteHelper.accessor("roleId", {
    header: "Role",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.original.roleId}
      </span>
    ),
  }),
  inviteHelper.accessor("expiresAt", {
    header: "Expires",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.expiresAt}</span>
    ),
  }),
  inviteHelper.accessor("acceptedAt", {
    header: "Accepted",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.acceptedAt ?? "—"}
      </span>
    ),
  }),
])

function OrgDetailPage() {
  const { orgId } = Route.useParams()
  const { setOrgId } = useAdminOrg()
  const [tab, setTab] = useState<Tab>("members")
  const [org, setOrg] = useState<OrgDetail | null>(null)
  const [members, setMembers] = useState<MemberRow[]>([])
  const [invites, setInvites] = useState<InviteRow[]>([])
  const [entitlements, setEntitlements] = useState<{
    plan: string
    seats?: number
  } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    setOrgId(orgId)
  }, [orgId, setOrgId])

  const load = useCallback(async () => {
    try {
      const [orgRes, membersRes, invitesRes, billingRes] = await Promise.all([
        adminFetch<OrgDetail>(`/admin/orgs/${orgId}`),
        adminFetch<{ items: MemberRow[] }>(`/admin/orgs/${orgId}/members`),
        adminFetch<{ items: InviteRow[] }>(`/orgs/${orgId}/invites`),
        adminFetch<{ plan: string; seats?: number }>(
          `/admin/billing/entitlements?orgId=${encodeURIComponent(orgId)}`
        ).catch(() => null),
      ])
      setOrg(orgRes)
      setMembers(membersRes.items ?? [])
      setInvites(invitesRes.items ?? [])
      setEntitlements(billingRes)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load org")
    }
  }, [orgId])

  useEffect(() => {
    void load()
  }, [load])

  const impersonate = useCallback(
    async (memberId: string) => {
      setBusy(memberId)
      try {
        await adminFetch("/admin/impersonate", {
          method: "POST",
          body: JSON.stringify({ organizationId: orgId, memberId }),
        })
        toast.success("Starting impersonation…")
        window.location.assign("http://localhost:5100/")
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Impersonate failed")
      } finally {
        setBusy(null)
      }
    },
    [orgId]
  )

  const memberColumns = useMemo(
    () => createMemberColumns(busy, (memberId) => void impersonate(memberId)),
    [busy, impersonate]
  )

  const tabs: { id: Tab; label: string }[] = [
    { id: "members", label: "Members" },
    { id: "invites", label: "Invites" },
    { id: "billing", label: "Billing" },
    { id: "keys", label: "API keys" },
    { id: "webhooks", label: "Webhooks" },
  ]

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <Link
          to="/orgs"
          className="text-xs text-muted-foreground hover:underline"
        >
          ← Orgs
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {org?.name ?? "Organization"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {org?.slug ?? orgId}
        </p>
      </div>

      <div className="flex flex-wrap gap-1">
        {tabs.map((t) => (
          <Button
            key={t.id}
            type="button"
            size="sm"
            variant={tab === t.id ? "default" : "outline"}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {tab === "members" ? (
        <DataTable
          columns={memberColumns}
          data={members}
          emptyMessage="No members"
        />
      ) : null}

      {tab === "invites" ? (
        <DataTable
          columns={inviteColumns}
          data={invites}
          emptyMessage="No invites"
        />
      ) : null}

      {tab === "billing" ? (
        <div className="border border-border p-4 text-sm">
          {entitlements ? (
            <>
              <div>
                Plan: <span className="font-medium">{entitlements.plan}</span>
              </div>
              <div className="text-muted-foreground">
                Seats: {entitlements.seats ?? "—"}
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">No entitlements found.</p>
          )}
          <Link to="/billing" className="mt-3 inline-block text-xs underline">
            Open billing lookup
          </Link>
        </div>
      ) : null}

      {tab === "keys" ? (
        <div className="text-sm">
          <Link to="/api-keys" className="underline">
            Manage API keys for this org →
          </Link>
        </div>
      ) : null}

      {tab === "webhooks" ? (
        <div className="text-sm">
          <Link to="/webhooks" className="underline">
            Manage webhook endpoints for this org →
          </Link>
        </div>
      ) : null}

      {!org ? (
        <Input readOnly value={orgId} className="max-w-md font-mono text-xs" />
      ) : null}
    </div>
  )
}
