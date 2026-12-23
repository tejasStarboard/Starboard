import { BuildingsIcon, DotsThreeIcon } from "@phosphor-icons/react"
import { createColumnHelper } from "@tanstack/react-table"
import { usePermissions, useSession } from "@workspace/auth/react"
import { useQueryErrorToast } from "@workspace/shell-kit"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import {
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item"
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
import { useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import {
  TeamMemberRemoveDialog,
  TeamMemberRoleDialog,
  TeamMemberViewDialog,
} from "@/components/team-member-dialogs"
import { useMembersQuery } from "@/hooks/use-settings-queries"
import { initialsFrom } from "@/lib/image-upload"
import type { TeamMember } from "@/lib/settings-schemas"

function formatJoinedDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value))
}

const columnHelper = createColumnHelper<DataTableFeatures, TeamMember>()

type TeamAction = "view" | "role" | "remove"

export function TeamView() {
  const { session, isPending } = useSession()
  const { hasPermission } = usePermissions()
  const orgId = session?.activeOrganizationId
  const query = useMembersQuery(orgId)
  const members = query.data
  const canManage = hasPermission("members:manage")
  const currentUserId = session?.user.id
  const [action, setAction] = useState<TeamAction | null>(null)
  const [selected, setSelected] = useState<TeamMember | null>(null)

  useQueryErrorToast(query.error)

  const tableData = useMemo(() => members ?? [], [members])

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => `${row.name} ${row.email}`, {
          id: "member",
          header: "Name",
          cell: ({ row }) => {
            const member = row.original
            const initials = initialsFrom(
              member.name,
              member.email.split("@")[0] || member.email
            )

            return (
              <div className="flex items-center gap-3">
                <Avatar size="sm">
                  {member.imageUrl ? (
                    <AvatarImage src={member.imageUrl} alt={member.name} />
                  ) : null}
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <ItemContent className="min-w-0">
                  <ItemTitle>{member.name}</ItemTitle>
                  <ItemDescription className="truncate">
                    {member.email}
                  </ItemDescription>
                </ItemContent>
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
            const isSelf = member.userId === currentUserId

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
                      onClick={() => {
                        setSelected(member)
                        setAction("view")
                      }}
                    >
                      View
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={!canManage}
                      onClick={() => {
                        setSelected(member)
                        setAction("role")
                      }}
                    >
                      {canManage ? "Manage role" : "Manage role (no access)"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={!canManage || isSelf}
                      variant="destructive"
                      onClick={() => {
                        setSelected(member)
                        setAction("remove")
                      }}
                    >
                      {!canManage
                        ? "Remove (no access)"
                        : isSelf
                          ? "Remove (you)"
                          : "Remove"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )
          },
        }),
      ]),
    [canManage, currentUserId]
  )

  if (isPending || (Boolean(orgId) && query.isPending)) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    )
  }

  if (!orgId) {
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

  if (query.isError || !members) {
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
    <>
      <DataTable
        columns={columns}
        data={tableData}
        emptyMessage="No team members yet."
      />
      <TeamMemberViewDialog
        orgId={orgId}
        memberId={selected?.id ?? null}
        open={action === "view"}
        onOpenChange={(open) => {
          if (!open) setAction(null)
        }}
      />
      <TeamMemberRoleDialog
        orgId={orgId}
        member={selected}
        open={action === "role"}
        onOpenChange={(open) => {
          if (!open) setAction(null)
        }}
      />
      <TeamMemberRemoveDialog
        orgId={orgId}
        member={selected}
        open={action === "remove"}
        onOpenChange={(open) => {
          if (!open) setAction(null)
        }}
      />
    </>
  )
}
