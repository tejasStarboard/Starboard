import {
  ArrowCounterClockwiseIcon,
  BuildingsIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react"
import { useSession } from "@workspace/auth/react"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useState } from "react"

import { CompanyForm } from "@/components/company-form"
import { useCompanyQuery } from "@/hooks/use-settings-queries"

export function CompanyView() {
  const { session, isPending } = useSession()
  const orgId = session?.activeOrganizationId
  const query = useCompanyQuery(orgId)
  const [formKey, setFormKey] = useState(0)

  useQueryErrorToast(query.error)

  if (isPending || (Boolean(orgId) && query.isPending)) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16" />
        <Skeleton className="h-40" />
        <Skeleton className="h-32" />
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
            Select an organization to manage company settings.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (query.isError || !query.data) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <WarningCircleIcon weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>Could not load organization</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Something went wrong while loading company settings. Refresh and try
            again.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => void query.refetch()}>
            <ArrowCounterClockwiseIcon data-icon="inline-start" />
            Refresh
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <CompanyForm
      key={`${query.data.id}:${formKey}`}
      company={query.data}
      orgId={orgId}
      onCompanySaved={() => setFormKey((value) => value + 1)}
    />
  )
}
