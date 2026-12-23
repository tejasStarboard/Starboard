import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toast } from "@workspace/shell-kit"
import { useState } from "react"

import { OptionCombobox } from "@/components/shared/option-combobox"
import { useRecordOptions } from "@/hooks/use-record-options"
import {
  addCampaignMember,
  createActivity,
  listActivities,
  listCampaignMembers,
  listCases,
  listContacts,
  listOpportunities,
  listRateRequests,
} from "@/lib/crm-api"
import { crmKeys } from "@/lib/crm-query-keys"

const RELATED_EMPTY: Record<string, string> = {
  Contacts: "No contacts on this account. Add one from Contacts.",
  Opportunities:
    "No opportunities on this account. Add one from Opportunities.",
  Activities: "No activities on this account. Add one from Activities.",
  Cases: "No cases on this account. Add one from Cases.",
  "Rate requests":
    "No rate requests on this account. Add one from Rate requests.",
}

function RelatedLink({
  to,
  id,
  label,
}: {
  to:
    | "/contacts/$contactId"
    | "/opportunities/$opportunityId"
    | "/activities/$activityId"
    | "/cases/$caseId"
    | "/rate-requests/$rateRequestId"
  id: string
  label: string
}) {
  const className = "block truncate text-sm hover:underline"
  if (to === "/contacts/$contactId") {
    return (
      <Link to={to} params={{ contactId: id }} className={className}>
        {label}
      </Link>
    )
  }
  if (to === "/opportunities/$opportunityId") {
    return (
      <Link to={to} params={{ opportunityId: id }} className={className}>
        {label}
      </Link>
    )
  }
  if (to === "/activities/$activityId") {
    return (
      <Link to={to} params={{ activityId: id }} className={className}>
        {label}
      </Link>
    )
  }
  if (to === "/cases/$caseId") {
    return (
      <Link to={to} params={{ caseId: id }} className={className}>
        {label}
      </Link>
    )
  }
  return (
    <Link to={to} params={{ rateRequestId: id }} className={className}>
      {label}
    </Link>
  )
}

function RelatedList({
  title,
  items,
  to,
}: {
  title: string
  items: Array<{ id: string; label: string }>
  to:
    | "/contacts/$contactId"
    | "/opportunities/$opportunityId"
    | "/activities/$activityId"
    | "/cases/$caseId"
    | "/rate-requests/$rateRequestId"
}) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {items.length === 0 ? (
        <Empty className="border p-3">
          <EmptyHeader>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>
              {RELATED_EMPTY[title] ?? "None yet."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup className="gap-1">
          {items.map((item) => (
            <Item key={item.id} size="xs" className="px-0 py-0.5">
              <ItemContent>
                <ItemTitle>
                  <RelatedLink to={to} id={item.id} label={item.label} />
                </ItemTitle>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      )}
    </section>
  )
}

export function AccountRelated({ accountId }: { accountId: string }) {
  const related = useQuery({
    queryKey: crmKeys.related(accountId),
    queryFn: async () => {
      const [contacts, opportunities, activities, cases, rateRequests] =
        await Promise.all([
          listContacts({ accountId }),
          listOpportunities({ accountId }),
          listActivities({ parentKind: "account", parentId: accountId }),
          listCases({ accountId }),
          listRateRequests({ accountId }),
        ])
      return { contacts, opportunities, activities, cases, rateRequests }
    },
  })

  if (related.isLoading) {
    return (
      <p className="text-xs text-muted-foreground" role="status">
        Loading related records…
      </p>
    )
  }

  const data = related.data
  if (!data) return null

  return (
    <div className="flex flex-col gap-4">
      <RelatedList
        title="Contacts"
        items={data.contacts.map((item) => ({ id: item.id, label: item.name }))}
        to="/contacts/$contactId"
      />
      <RelatedList
        title="Opportunities"
        items={data.opportunities.map((item) => ({
          id: item.id,
          label: item.name,
        }))}
        to="/opportunities/$opportunityId"
      />
      <RelatedList
        title="Activities"
        items={data.activities.map((item) => ({
          id: item.id,
          label: item.subject,
        }))}
        to="/activities/$activityId"
      />
      <RelatedList
        title="Cases"
        items={data.cases.map((item) => ({ id: item.id, label: item.subject }))}
        to="/cases/$caseId"
      />
      <RelatedList
        title="Rate requests"
        items={data.rateRequests.map((item) => ({
          id: item.id,
          label: item.name,
        }))}
        to="/rate-requests/$rateRequestId"
      />
    </div>
  )
}

export function CampaignMembers({ campaignId }: { campaignId: string }) {
  const queryClient = useQueryClient()
  const [memberKind, setMemberKind] = useState("account")
  const [memberId, setMemberId] = useState("")
  const membersOptions = useRecordOptions(memberKind)
  const members = useQuery({
    queryKey: crmKeys.members(campaignId),
    queryFn: () => listCampaignMembers(campaignId),
  })
  const add = useMutation({
    mutationFn: () =>
      addCampaignMember(campaignId, memberKind, memberId.trim()),
    onSuccess: async () => {
      setMemberId("")
      await queryClient.invalidateQueries({
        queryKey: crmKeys.members(campaignId),
      })
      toast.success("Member added")
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not add member"
      )
    },
  })
  const items = members.data ?? []
  return (
    <section className="flex flex-col gap-2">
      {items.length === 0 ? (
        <Empty className="border p-3">
          <EmptyHeader>
            <EmptyTitle>No members yet</EmptyTitle>
            <EmptyDescription>
              Add an account, contact, or lead below.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup className="gap-1">
          {items.map((item) => (
            <Item key={item.id} size="xs">
              <ItemContent>
                <ItemTitle>{item.memberKind}</ItemTitle>
                <ItemDescription className="truncate">
                  {item.memberId}
                </ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      )}
      <div className="flex flex-col gap-2">
        <Label className="text-xs text-muted-foreground">Add member</Label>
        <Select
          value={memberKind}
          onValueChange={(value) => {
            if (!value) return
            setMemberKind(value)
            setMemberId("")
          }}
        >
          <SelectTrigger className="h-7">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["account", "contact", "lead"].map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <OptionCombobox
          value={memberId}
          options={membersOptions.data ?? []}
          onValueChange={setMemberId}
          placeholder="Search member"
          emptyLabel="No matching record."
          aria-label="Member"
        />
        <Button
          size="sm"
          variant="outline"
          disabled={add.isPending || !memberId.trim()}
          onClick={() => add.mutate()}
        >
          Add member
        </Button>
      </div>
    </section>
  )
}

export function RateRequestRelated({
  rateRequestId,
}: {
  rateRequestId: string
}) {
  const queryClient = useQueryClient()
  const activities = useQuery({
    queryKey: crmKeys.list("activity", {
      parentKind: "rate_request",
      parentId: rateRequestId,
    }),
    queryFn: () =>
      listActivities({ parentKind: "rate_request", parentId: rateRequestId }),
  })
  const logCall = useMutation({
    mutationFn: () =>
      createActivity({
        kind: "call",
        subject: "Vendor call",
        parentKind: "rate_request",
        parentId: rateRequestId,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success("Call logged")
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not log call")
    },
  })
  const items = activities.data ?? []
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-end">
        <Button
          size="sm"
          variant="outline"
          disabled={logCall.isPending}
          onClick={() => logCall.mutate()}
        >
          Log call
        </Button>
      </div>
      {items.length === 0 ? (
        <Empty className="border p-3">
          <EmptyHeader>
            <EmptyTitle>No outreach yet</EmptyTitle>
            <EmptyDescription>Log a vendor call.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup className="gap-1">
          {items.map((item) => (
            <Item key={item.id} size="xs" className="px-0 py-0.5">
              <ItemContent>
                <ItemTitle>
                  <Link
                    to="/activities/$activityId"
                    params={{ activityId: item.id }}
                    className="truncate hover:underline"
                  >
                    {item.subject}
                  </Link>
                </ItemTitle>
                <ItemDescription>{item.kind}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      )}
    </section>
  )
}

export function OpportunityQuoteLink({ quoteId }: { quoteId: string | null }) {
  if (!quoteId) return null
  return (
    <Button
      size="sm"
      variant="outline"
      nativeButton={false}
      render={<a href={`/quotes/${quoteId}`} />}
    >
      Open quote
    </Button>
  )
}
