import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { cn } from "@workspace/ui/lib/utils";
import { useState } from "react";

import { ActivitySection } from "@/components/detail/quote-activity-section";
import {
  QuoteLabelsField,
  QuotePropertyFields,
  QuoteTotalsFields,
} from "@/components/detail/quote-property-fields";
import { SidebarSection } from "@/components/detail/quote-sidebar-section";
import type { CustomerOption } from "@/components/shared/customer-combobox";
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select";
import {
  readSidebarSectionOpen,
  writeSidebarSectionOpen,
  type SidebarSectionId,
} from "@/lib/quote-display";
import type { QuoteDraftFormValues } from "@/lib/quote-form-schema";
import type { BookingRequest, QuoteEvent } from "@/lib/quotes-api";
import type { QuoteStatus } from "@workspace/quotes";

type QuoteDraftForm = {
  Field: (props: {
    name: keyof QuoteDraftFormValues;
    children: (field: {
      state: { value: unknown };
      handleChange: (value: never) => void;
    }) => React.ReactNode;
  }) => React.ReactNode;
};

type QuotePropertiesPanelProps = {
  disabled?: boolean;
  className?: string;
  variant?: "rail" | "sheet";
  status: string;
  ownerUserId: string | null;
  ownerName?: string | null;
  owners: QuoteOwnerOption[];
  customerOptions?: CustomerOption[];
  labelSuggestions?: string[];
  sellTotal: string | null;
  buyTotal: string | null;
  displayCurrency: string;
  events?: QuoteEvent[];
  bookings?: BookingRequest[];
  supersedesQuoteId?: string | null;
  form: QuoteDraftForm;
  tierOptions: Array<{ value: string; label: string }>;
  appliedTierName: string | null;
  onStatusChange: (status: QuoteStatus) => void | Promise<void>;
  onOwnerChange: (ownerUserId: string | null) => void | Promise<void>;
};

export function QuotePropertiesPanel({
  disabled = false,
  className,
  variant = "rail",
  status,
  ownerUserId,
  ownerName,
  owners,
  customerOptions = [],
  labelSuggestions = [],
  sellTotal,
  buyTotal,
  displayCurrency,
  events = [],
  bookings = [],
  supersedesQuoteId = null,
  form,
  tierOptions,
  appliedTierName,
  onStatusChange,
  onOwnerChange,
}: QuotePropertiesPanelProps) {
  const isSheet = variant === "sheet";
  const [sectionOpen, setSectionOpen] = useState<
    Record<SidebarSectionId, boolean>
  >(() => ({
    properties: readSidebarSectionOpen("properties", true),
    labels: readSidebarSectionOpen("labels", true),
    totals: readSidebarSectionOpen("totals", true),
    activity: readSidebarSectionOpen("activity", true),
  }));

  const setSectionOpenState = (id: SidebarSectionId, open: boolean) => {
    setSectionOpen((prev) => {
      const next = { ...prev, [id]: open };
      writeSidebarSectionOpen(id, open);
      return next;
    });
  };

  const propertiesContent = (
    <QuotePropertyFields
      form={form}
      disabled={disabled}
      status={status}
      ownerUserId={ownerUserId}
      ownerName={ownerName}
      owners={owners}
      customerOptions={customerOptions}
      tierOptions={tierOptions}
      appliedTierName={appliedTierName}
      onStatusChange={onStatusChange}
      onOwnerChange={onOwnerChange}
    />
  );

  const labelsContent = (
    <QuoteLabelsField
      form={form}
      disabled={disabled}
      labelSuggestions={labelSuggestions}
    />
  );

  const totalsContent = (
    <QuoteTotalsFields
      sellTotal={sellTotal}
      buyTotal={buyTotal}
      displayCurrency={displayCurrency}
    />
  );

  const activityContent = (
    <ActivitySection
      events={events}
      bookings={bookings}
      owners={owners}
      supersedesQuoteId={supersedesQuoteId}
    />
  );

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden border-t bg-card/30 lg:border-t-0 lg:border-l",
        className,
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
              <TabsTrigger value="labels" className="flex-none px-3">
                Labels
              </TabsTrigger>
              <TabsTrigger value="totals" className="flex-none px-3">
                Totals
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
            value="labels"
            className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            {labelsContent}
          </TabsContent>
          <TabsContent
            value="totals"
            className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            {totalsContent}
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
            title="Labels"
            open={sectionOpen.labels}
            onOpenChange={(open) => setSectionOpenState("labels", open)}
          >
            {labelsContent}
          </SidebarSection>
          <SidebarSection
            title="Totals"
            open={sectionOpen.totals}
            onOpenChange={(open) => setSectionOpenState("totals", open)}
            grow={false}
          >
            {totalsContent}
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
  );
}
