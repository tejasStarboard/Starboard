import type {
  BookingAmendment,
  BookingDetailRow,
  BookingFormSnapshot,
  BookingStatus,
} from "@workspace/bookings"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"

import { BookingActivitySection } from "@/components/detail/booking-activity-section"
import {
  BookingIdentifierFields,
  BookingLoadFields,
  BookingPropertyFields,
} from "@/components/detail/booking-property-fields"
import { SidebarSection } from "@/components/detail/booking-sidebar-section"
import {
  readSidebarSectionOpen,
  writeSidebarSectionOpen,
  type SidebarSectionId,
} from "@/lib/booking-display"

export function BookingPropertiesPanel({
  booking,
  form,
  amendments,
  externalBookingId,
  externalQuoteId,
  disabled,
  variant = "rail",
  className,
  onStatusChange,
  onExternalBookingIdChange,
  onExternalQuoteIdChange,
}: {
  booking: BookingDetailRow
  form: BookingFormSnapshot
  amendments: BookingAmendment[]
  externalBookingId: string
  externalQuoteId: string
  disabled: boolean
  variant?: "rail" | "sheet"
  className?: string
  onStatusChange: (status: BookingStatus) => Promise<void>
  onExternalBookingIdChange: (value: string) => void
  onExternalQuoteIdChange: (value: string) => void
}) {
  const isSheet = variant === "sheet"
  const [sectionOpen, setSectionOpen] = useState<
    Record<SidebarSectionId, boolean>
  >(() => ({
    properties: readSidebarSectionOpen("properties", true),
    identifiers: readSidebarSectionOpen("identifiers", true),
    load: readSidebarSectionOpen("load", true),
    activity: readSidebarSectionOpen("activity", true),
  }))

  const setSectionOpenState = (id: SidebarSectionId, open: boolean) => {
    setSectionOpen((prev) => {
      const next = { ...prev, [id]: open }
      writeSidebarSectionOpen(id, open)
      return next
    })
  }

  const propertiesContent = (
    <BookingPropertyFields
      booking={booking}
      form={form}
      disabled={disabled}
      onStatusChange={onStatusChange}
    />
  )
  const identifiersContent = (
    <BookingIdentifierFields
      booking={booking}
      externalBookingId={externalBookingId}
      externalQuoteId={externalQuoteId}
      disabled={disabled}
      onExternalBookingIdChange={onExternalBookingIdChange}
      onExternalQuoteIdChange={onExternalQuoteIdChange}
    />
  )
  const loadContent = <BookingLoadFields booking={booking} form={form} />
  const activityContent = (
    <BookingActivitySection
      amendments={amendments}
      ownerUserId={booking.ownerUserId}
      ownerName={booking.ownerName}
    />
  )

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden border-t bg-card/30 lg:border-t-0 lg:border-l",
        className
      )}
    >
      {isSheet ? (
        <Tabs
          defaultValue="properties"
          className="flex h-full min-h-0 flex-col gap-0"
        >
          <div className="shrink-0 border-b px-3 pt-1">
            <TabsList
              variant="line"
              className="h-9 w-full justify-start gap-0 overflow-x-auto rounded-none bg-transparent p-0"
            >
              <TabsTrigger value="properties" className="flex-none px-3">
                Properties
              </TabsTrigger>
              <TabsTrigger value="identifiers" className="flex-none px-3">
                Identifiers
              </TabsTrigger>
              <TabsTrigger value="load" className="flex-none px-3">
                Load
              </TabsTrigger>
              <TabsTrigger value="activity" className="flex-none px-3">
                Activity
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent
            value="properties"
            className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            {propertiesContent}
          </TabsContent>
          <TabsContent
            value="identifiers"
            className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            {identifiersContent}
          </TabsContent>
          <TabsContent
            value="load"
            className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            {loadContent}
          </TabsContent>
          <TabsContent
            value="activity"
            className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            {activityContent}
          </TabsContent>
        </Tabs>
      ) : (
        <>
          <SidebarSection
            title="Properties"
            open={sectionOpen.properties}
            onOpenChange={(open) => setSectionOpenState("properties", open)}
          >
            {propertiesContent}
          </SidebarSection>
          <SidebarSection
            title="Identifiers"
            open={sectionOpen.identifiers}
            onOpenChange={(open) => setSectionOpenState("identifiers", open)}
          >
            {identifiersContent}
          </SidebarSection>
          <SidebarSection
            title="Load"
            open={sectionOpen.load}
            onOpenChange={(open) => setSectionOpenState("load", open)}
            grow={false}
          >
            {loadContent}
          </SidebarSection>
          <SidebarSection
            title="Activity"
            open={sectionOpen.activity}
            onOpenChange={(open) => setSectionOpenState("activity", open)}
          >
            {activityContent}
          </SidebarSection>
        </>
      )}
    </aside>
  )
}
