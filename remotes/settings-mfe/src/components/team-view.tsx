import { BuildingsIcon, DotsThreeIcon } from "@phosphor-icons/react"
import { createColumnHelper } from "@tanstack/react-table"
import { useSession } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useEffect, useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import type { TeamMember } from "@/lib/settings-schemas"

type MembersResponse = {
  members: TeamMember[]
}

async function fetchMembers(): Promise<TeamMember[]> {
  const res = await fetch("/api/v1/settings/members", {
    credentials: "include",
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Failed to load members (${res.status})`)
  }
  const data = (await res.json()) as MembersResponse
  return data.members
}

function initialsFrom(name: string, email: string) {
  const source = name.trim() || email.split("@")[0] || email
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

function formatJoinedDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value))
}

const columnHelper = createColumnHelper<DataTableFeatures, TeamMember>()

const columns = columnHelper.columns([
  columnHelper.accessor((row) => `${row.name} ${row.email}`, {
    id: "member",
    header: "Name",
    cell: ({ row }) => {
      const member = row.original
      const initials = initialsFrom(member.name, member.email)

      return (
        <div className="flex items-center gap-3">
          <Avatar size="sm">
            {member.imageUrl ? (
              <AvatarImage src={member.imageUrl} alt={member.name} />
            ) : null}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {member.name}
            </p>
            <p className="truncate text-muted-foreground">{member.email}</p>
          </div>
        </div>
      )
    },
  }),
  columnHelper.accessor("role", {
    header: "Role",
    cell: ({ row }) => (
      <Badge variant="secondary">{row.original.role}</Badge>
    ),
  }),
  columnHelper.accessor("joinedAt", {
    header: "Date joined",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatJoinedDate(row.original.joinedAt)}
      </span>
    ),
  }),
  columnHelper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const member = row.original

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
              <span className="sr-only">Open menu for {member.name}</span>
              <DotsThreeIcon weight="bold" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40">
              <DropdownMenuItem
                onClick={() => toast.info(`View ${member.name}`)}
              >
                View
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => toast.info(`Manage role for ${member.name}`)}
              >
                Manage role
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => toast.info(`Remove ${member.name}`)}
              >
                Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )
    },
  }),
])

export function TeamView() {
  const { session, isPending } = useSession()
  const [members, setMembers] = useState<TeamMember[] | null | undefined>(
    undefined
  )

  useEffect(() => {
    if (!session?.activeOrganizationId) {
      setMembers(null)
      return
    }

    let cancelled = false
    setMembers(undefined)

    void fetchMembers()
      .then((items) => {
        if (!cancelled) setMembers(items)
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setMembers(null)
          toast.error(err.message)
        }
      })

    return () => {
      cancelled = true
    }
  }, [session?.activeOrganizationId])

  const tableData = useMemo(() => members ?? [], [members])

  if (isPending || members === undefined) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    )
  }

  if (!session?.activeOrganizationId) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BuildingsIcon weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>No organization selected</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Select an organization to view team members.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (members === null) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyTitle>Could not load members</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Something went wrong loading the team roster. Try again.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <DataTable
      columns={columns}
      data={tableData}
      emptyMessage="No team members yet."
    />
  )
}
