import { DotsThreeIcon, MagnifyingGlassIcon } from "@phosphor-icons/react"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { adminFetch, type OrgSummary } from "@/lib/admin-api"
import { useAdminOrg } from "@/lib/admin-org"

export const Route = createFileRoute("/_app/orgs/")({
  component: OrgsListPage,
})

type SortKey = "newest" | "oldest" | "name-asc" | "name-desc" | "slug-asc"

function createdTime(org: OrgSummary): number {
  return org.createdAt ? Date.parse(org.createdAt) : 0
}

function formatCreatedAt(value?: string): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)
}

function sortOrgs(items: OrgSummary[], sort: SortKey): OrgSummary[] {
  const next = [...items]
  next.sort((a, b) => {
    switch (sort) {
      case "oldest":
        return createdTime(a) - createdTime(b)
      case "name-asc":
        return a.name.localeCompare(b.name)
      case "name-desc":
        return b.name.localeCompare(a.name)
      case "slug-asc":
        return a.slug.localeCompare(b.slug)
      case "newest":
      default:
        return createdTime(b) - createdTime(a)
    }
  })
  return next
}

const columnHelper = createColumnHelper<DataTableFeatures, OrgSummary>()

function createColumns(onSelect: (orgId: string) => void) {
  return columnHelper.columns([
    columnHelper.accessor("name", {
      header: "Name",
      cell: ({ row }) => (
        <Link
          to="/orgs/$orgId"
          params={{ orgId: row.original.id }}
          onClick={() => onSelect(row.original.id)}
          className="font-medium text-foreground hover:underline"
        >
          {row.original.name}
        </Link>
      ),
    }),
    columnHelper.accessor("slug", {
      header: "Slug",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.slug}</span>
      ),
    }),
    columnHelper.accessor((row) => row.memberCount ?? 0, {
      id: "members",
      header: "Members",
      cell: ({ row }) => (
        <span className="text-muted-foreground tabular-nums">
          {row.original.memberCount ?? 0}
        </span>
      ),
    }),
    columnHelper.accessor((row) => row.plan ?? "free", {
      id: "plan",
      header: "Plan",
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.plan ?? "free"}</Badge>
      ),
    }),
    columnHelper.accessor("createdAt", {
      header: "Created",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatCreatedAt(row.original.createdAt)}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const org = row.original
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                  />
                }
              >
                <span className="sr-only">Open menu for {org.name}</span>
                <DotsThreeIcon weight="bold" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuItem
                  render={
                    <Link
                      to="/orgs/$orgId"
                      params={{ orgId: org.id }}
                      onClick={() => onSelect(org.id)}
                    />
                  }
                >
                  Open
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={
                    <Link to="/api-keys" onClick={() => onSelect(org.id)} />
                  }
                >
                  API keys
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={
                    <Link to="/webhooks" onClick={() => onSelect(org.id)} />
                  }
                >
                  Webhooks
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  render={
                    <Link to="/billing" onClick={() => onSelect(org.id)} />
                  }
                >
                  Billing
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    }),
  ])
}

function OrgsListPage() {
  const { orgs, loading, setOrgId, refreshOrgs } = useAdminOrg()
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<SortKey>("newest")
  const [createName, setCreateName] = useState("")
  const [creating, setCreating] = useState(false)

  const createOrg = async () => {
    const name = createName.trim()
    if (!name) {
      toast.error("Organization name is required")
      return
    }
    setCreating(true)
    try {
      const result = await adminFetch<{ organization: { id: string } }>(
        "/admin/orgs",
        {
          method: "POST",
          body: JSON.stringify({ name }),
        }
      )
      setCreateName("")
      await refreshOrgs()
      setOrgId(result.organization.id)
      toast.success(`Created ${name}`)
      void navigate({
        to: "/orgs/$orgId",
        params: { orgId: result.organization.id },
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create org")
    } finally {
      setCreating(false)
    }
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = q
      ? orgs.filter(
          (org) =>
            org.name.toLowerCase().includes(q) ||
            org.slug.toLowerCase().includes(q) ||
            org.id.toLowerCase().includes(q) ||
            (org.plan ?? "").toLowerCase().includes(q)
        )
      : orgs
    return sortOrgs(filtered, sort)
  }, [orgs, search, sort])

  const columns = useMemo(() => createColumns(setOrgId), [setOrgId])

  const emptyMessage = loading
    ? "Loading…"
    : orgs.length === 0
      ? "No organizations yet."
      : "No organizations match."

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Organizations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Admin view of all tenants. Open an org for members, invites, and
            billing.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refreshOrgs()}
        >
          Refresh
        </Button>
      </div>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void createOrg()
        }}
      >
        <div className="flex min-w-[16rem] flex-1 flex-col gap-1.5">
          <label
            htmlFor="create-org-name"
            className="text-xs font-medium text-muted-foreground"
          >
            New organization
          </label>
          <Input
            id="create-org-name"
            value={createName}
            onChange={(event) => setCreateName(event.target.value)}
            placeholder="Acme Shipping"
            autoComplete="organization"
          />
        </div>
        <Button type="submit" size="sm" disabled={creating}>
          {creating ? "Creating…" : "Create organization"}
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="max-w-md min-w-[16rem] flex-1">
          <InputGroupAddon>
            <MagnifyingGlassIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search by name, slug, id, or plan…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search organizations"
          />
        </InputGroup>
        <NativeSelect
          value={sort}
          onChange={(event) => setSort(event.target.value as SortKey)}
          aria-label="Sort organizations"
        >
          <NativeSelectOption value="newest">Newest</NativeSelectOption>
          <NativeSelectOption value="oldest">Oldest</NativeSelectOption>
          <NativeSelectOption value="name-asc">Name A–Z</NativeSelectOption>
          <NativeSelectOption value="name-desc">Name Z–A</NativeSelectOption>
          <NativeSelectOption value="slug-asc">Slug A–Z</NativeSelectOption>
        </NativeSelect>
      </div>

      <DataTable columns={columns} data={visible} emptyMessage={emptyMessage} />
    </div>
  )
}
