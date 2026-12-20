import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute, Link } from "@tanstack/react-router"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useCallback, useEffect, useMemo, useState } from "react"
import { z } from "zod"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { useAdminOrgDetail } from "@/hooks/use-admin-org-detail"
import { adminFetch, type InviteRow, type MemberRow } from "@/lib/admin-api"
import { useAdminOrg } from "@/lib/admin-org"

const orgTabSchema = z.object({
  tab: z.enum(["members", "invites", "billing", "keys", "webhooks"]).optional(),
})

export const Route = createFileRoute("/_app/orgs/$orgId")({
  validateSearch: orgTabSchema,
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
  const { tab: tabSearch } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { setOrgId } = useAdminOrg()
  const detail = useAdminOrgDetail(orgId)
  const { org, members, invites, entitlements } = detail
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteToken, setInviteToken] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const tab: Tab = tabSearch ?? "members"
  const [busy, setBusy] = useState<string | null>(null)

  const setTab = (next: Tab) => {
    void navigate({
      search: (prev) => ({ ...prev, tab: next }),
    })
  }

  useQueryErrorToast(detail.error)

  useEffect(() => {
    setOrgId(orgId)
  }, [orgId, setOrgId])

  const sendInvite = useCallback(async () => {
    const email = inviteEmail.trim()
    if (!email) {
      toast.error("Email is required")
      return
    }
    setInviting(true)
    try {
      const invite = await adminFetch<{ token?: string }>(
        `/orgs/${orgId}/invites`,
        {
          method: "POST",
          body: JSON.stringify({ email }),
        }
      )
      setInviteEmail("")
      setInviteToken(invite.token ?? null)
      await detail.refetchInvites()
      toast.success(`Invited ${email}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invite failed")
    } finally {
      setInviting(false)
    }
  }, [detail, inviteEmail, orgId])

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
        <div className="flex flex-col gap-4">
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void sendInvite()
            }}
          >
            <div className="flex min-w-[16rem] flex-1 flex-col gap-1.5">
              <label
                htmlFor="invite-email"
                className="text-xs font-medium text-muted-foreground"
              >
                Invite owner by email
              </label>
              <Input
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="owner@example.com"
                autoComplete="email"
              />
            </div>
            <Button type="submit" size="sm" disabled={inviting}>
              {inviting ? "Sending…" : "Send invite"}
            </Button>
          </form>
          {inviteToken ? (
            <p className="text-sm text-muted-foreground">
              Invite token:{" "}
              <span className="font-mono text-foreground">{inviteToken}</span>
            </p>
          ) : null}
          <DataTable
            columns={inviteColumns}
            data={invites}
            emptyMessage="No invites"
          />
        </div>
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
