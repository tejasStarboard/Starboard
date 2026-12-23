import { ACTIVITY_KINDS, readFreightAccountDetails } from "@workspace/crm"
import {
  GlobeIcon,
  MapPinIcon,
  PhoneIcon,
  PulseIcon,
  TagIcon,
} from "@phosphor-icons/react"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"

import { CompanyRoleFields } from "@/components/editor/company-role-fields"
import {
  AccountRelated,
  CampaignMembers,
  RateRequestRelated,
} from "@/components/editor/record-related"
import {
  PropertyItem,
  SidebarSection,
} from "@/components/editor/record-sidebar-section"
import { OptionCombobox } from "@/components/shared/option-combobox"
import {
  readSidebarSectionOpen,
  statusLabel,
  writeSidebarSectionOpen,
  type SidebarSectionId,
} from "@/lib/record-display"
import type { CrmBrowseConfig, CrmBrowseKind } from "@/lib/object-config"

type PanelSection = {
  id: SidebarSectionId
  title: string
  content: React.ReactNode
}

export function RecordPropertiesPanel({
  kind,
  id,
  draft,
  details,
  config,
  variant = "rail",
  className,
  onPatch,
  onPatchDetails,
}: {
  kind: CrmBrowseKind
  id: string
  draft: Record<string, unknown>
  details: Record<string, unknown>
  config: CrmBrowseConfig
  variant?: "rail" | "sheet"
  className?: string
  onPatch: (key: string, value: unknown) => void
  onPatchDetails: (key: string, value: unknown) => void
}) {
  const isSheet = variant === "sheet"
  const [sectionOpen, setSectionOpen] = useState<
    Record<SidebarSectionId, boolean>
  >(() => ({
    properties: readSidebarSectionOpen("properties", true),
    related: readSidebarSectionOpen("related", true),
    members: readSidebarSectionOpen("members", true),
    outreach: readSidebarSectionOpen("outreach", true),
  }))

  const setSectionOpenState = (sectionId: SidebarSectionId, open: boolean) => {
    setSectionOpen((prev) => {
      const next = { ...prev, [sectionId]: open }
      writeSidebarSectionOpen(sectionId, open)
      return next
    })
  }

  const statusValue =
    typeof draft[config.statusField] === "string"
      ? String(draft[config.statusField])
      : (config.statusOptions[0] ?? "")
  const account = kind === "account" ? readFreightAccountDetails(details) : null

  const properties = (
    <div className="flex flex-col gap-0.5">
      <PropertyItem
        icon={<PulseIcon />}
        label={config.statusField === "stage" ? "Stage" : "Status"}
      >
        <Select
          value={statusValue}
          onValueChange={(value) => value && onPatch(config.statusField, value)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {config.statusOptions.map((item) => (
              <SelectItem key={item} value={item}>
                {statusLabel(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PropertyItem>

      {kind === "activity" ? (
        <PropertyItem icon={<TagIcon />} label="Kind">
          <OptionCombobox
            value={typeof draft.kind === "string" ? draft.kind : "note"}
            options={ACTIVITY_KINDS.map((item) => ({
              value: item,
              label: item,
            }))}
            onValueChange={(value) => onPatch("kind", value || "note")}
            placeholder="Kind"
            emptyLabel="No matching kind."
            aria-label="Activity kind"
          />
        </PropertyItem>
      ) : null}

      {kind === "rate_request" ? (
        <PropertyItem icon={<TagIcon />} label="Quote id">
          <Input
            value={typeof draft.quoteId === "string" ? draft.quoteId : ""}
            aria-label="Quote id"
            placeholder="Set quote id"
            onChange={(event) => onPatch("quoteId", event.target.value || null)}
          />
        </PropertyItem>
      ) : null}

      {account ? (
        <>
          <CompanyRoleFields
            compact
            roles={account.roles}
            onRoles={(roles) => onPatchDetails("roles", roles)}
          />
          <PropertyItem icon={<PhoneIcon />} label="Phone">
            <Input
              value={account.phone ?? ""}
              aria-label="Phone"
              placeholder="Set phone"
              onChange={(event) => onPatchDetails("phone", event.target.value)}
            />
          </PropertyItem>
          <PropertyItem icon={<GlobeIcon />} label="Website">
            <Input
              value={account.website ?? ""}
              aria-label="Website"
              placeholder="Set website"
              onChange={(event) =>
                onPatchDetails("website", event.target.value)
              }
            />
          </PropertyItem>
          <PropertyItem icon={<MapPinIcon />} label="Billing address">
            <Input
              value={account.billingAddress ?? ""}
              aria-label="Billing address"
              placeholder="Set address"
              onChange={(event) =>
                onPatchDetails("billingAddress", event.target.value)
              }
            />
          </PropertyItem>
        </>
      ) : null}
    </div>
  )

  const sections: PanelSection[] = [
    { id: "properties", title: "Properties", content: properties },
  ]
  if (kind === "account") {
    sections.push({
      id: "related",
      title: "Related",
      content: <AccountRelated accountId={id} />,
    })
  }
  if (kind === "campaign") {
    sections.push({
      id: "members",
      title: "Members",
      content: <CampaignMembers campaignId={id} />,
    })
  }
  if (kind === "rate_request") {
    sections.push({
      id: "outreach",
      title: "Outreach",
      content: <RateRequestRelated rateRequestId={id} />,
    })
  }

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden border-t bg-card/30 lg:border-t-0 lg:border-l",
        className
      )}
    >
      {isSheet ? (
        <Tabs
          defaultValue={sections[0]?.id ?? "properties"}
          className="flex h-full min-h-0 flex-col gap-0"
        >
          <div className="shrink-0 border-b px-3 pt-1">
            <TabsList
              variant="line"
              className="h-9 w-full justify-start gap-0 overflow-x-auto rounded-none bg-transparent p-0"
            >
              {sections.map((section) => (
                <TabsTrigger
                  key={section.id}
                  value={section.id}
                  className="flex-none px-3"
                >
                  {section.title}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {sections.map((section) => (
            <TabsContent
              key={section.id}
              value={section.id}
              className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
            >
              {section.content}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        sections.map((section) => (
          <SidebarSection
            key={section.id}
            title={section.title}
            open={sectionOpen[section.id]}
            onOpenChange={(open) => setSectionOpenState(section.id, open)}
          >
            {section.content}
          </SidebarSection>
        ))
      )}
    </aside>
  )
}
