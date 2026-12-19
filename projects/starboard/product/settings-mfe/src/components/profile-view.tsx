import { useSession } from "@workspace/auth/react"
import { useQueryErrorToast } from "@workspace/shell-kit"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useState } from "react"

import { ProfileForm } from "@/components/profile-form"
import { useProfileQuery } from "@/hooks/use-settings-queries"

export function ProfileView() {
  const { session, isPending } = useSession()
  const userId = session?.user?.id
  const query = useProfileQuery(userId)
  const [formKey, setFormKey] = useState(0)

  useQueryErrorToast(query.error)

  if (isPending || (Boolean(userId) && query.isPending)) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16" />
        <Skeleton className="h-40" />
        <Skeleton className="h-32" />
      </div>
    )
  }

  if (!session?.user || query.isError || !query.data) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>Sign in required</EmptyTitle>
          <EmptyDescription>
            Sign in to manage your profile and notification defaults.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <ProfileForm
      key={`${query.data.id}:${formKey}`}
      profile={query.data}
      userId={userId ?? query.data.id}
      onProfileSaved={() => setFormKey((value) => value + 1)}
    />
  )
}
