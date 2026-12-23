import { toast } from "@workspace/shell-kit"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Label } from "@workspace/ui/components/label"
import { Separator } from "@workspace/ui/components/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useEffect, useState } from "react"

import {
  useMemberMutations,
  useMemberQuery,
  useTeamRolesQuery,
} from "@/hooks/use-settings-queries"
import type { TeamMember } from "@/lib/settings-schemas"

function formatJoinedDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value))
}

export function TeamMemberViewDialog({
  orgId,
  memberId,
  open,
  onOpenChange,
}: {
  orgId: string
  memberId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const query = useMemberQuery(orgId, open ? memberId : null)
  const member = query.data

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0">
        <DialogHeader className="p-4">
          <DialogTitle>Team member</DialogTitle>
          <DialogDescription>
            Membership, role, and the date this person joined.
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <div className="p-4">
          {query.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-4 w-32" />
            </div>
          ) : query.isError || !member ? (
            <p className="text-sm text-muted-foreground">
              Could not load this member. Close and try again.
            </p>
          ) : (
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{member.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd>{member.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Role</dt>
                <dd>{member.role}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Joined</dt>
                <dd>{formatJoinedDate(member.joinedAt)}</dd>
              </div>
            </dl>
          )}
        </div>
        <Separator />
        <DialogFooter className="p-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function TeamMemberRoleDialog({
  orgId,
  member,
  open,
  onOpenChange,
}: {
  orgId: string
  member: TeamMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const rolesQuery = useTeamRolesQuery(orgId, open)
  const mutations = useMemberMutations(orgId)
  const [roleId, setRoleId] = useState(member?.roleId ?? "")

  useEffect(() => {
    setRoleId(member?.roleId ?? "")
  }, [member?.roleId, open])

  const roles = rolesQuery.data ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0">
        <DialogHeader className="p-4">
          <DialogTitle>Manage role</DialogTitle>
          <DialogDescription>
            Change the role for {member?.name ?? "this member"}.
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <div className="p-4">
          {rolesQuery.isPending ? (
            <Skeleton className="h-8 w-full" />
          ) : rolesQuery.isError ? (
            <p className="text-sm text-muted-foreground">
              Could not load roles. Close and try again.
            </p>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="team-member-role">Role</Label>
              <Select
                items={roles.map((role) => ({
                  value: role.id,
                  label: role.name,
                }))}
                value={roleId}
                onValueChange={(value) => {
                  if (value) setRoleId(value)
                }}
              >
                <SelectTrigger id="team-member-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <Separator />
        <DialogFooter className="p-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={
              !member ||
              !roleId ||
              roleId === member.roleId ||
              mutations.updateRole.isPending
            }
            onClick={() => {
              if (!member) return
              mutations.updateRole.mutate(
                { memberId: member.id, roleId },
                {
                  onSuccess: () => {
                    toast.success("Role updated")
                    onOpenChange(false)
                  },
                  onError: (err) => {
                    toast.error(
                      err instanceof Error
                        ? err.message
                        : "Could not update role"
                    )
                  },
                }
              )
            }}
          >
            Save role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function TeamMemberRemoveDialog({
  orgId,
  member,
  open,
  onOpenChange,
}: {
  orgId: string
  member: TeamMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const mutations = useMemberMutations(orgId)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Remove {member?.name ?? "member"}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            They lose access to this organization. You can invite them again
            later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep member</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={!member || mutations.remove.isPending}
            onClick={() => {
              if (!member) return
              mutations.remove.mutate(member.id, {
                onSuccess: () => {
                  toast.success("Member removed")
                  onOpenChange(false)
                },
                onError: (err) => {
                  toast.error(
                    err instanceof Error
                      ? err.message
                      : "Could not remove member"
                  )
                },
              })
            }}
          >
            Remove
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
