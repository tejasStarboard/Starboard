import type { DocumentPackKind } from "@workspace/documents"

export type PackFilter = "all" | DocumentPackKind

export const templateKeys = {
  all: ["templates"] as const,
  list: (pack: PackFilter) => [...templateKeys.all, "list", pack] as const,
  detail: (templateId: string) =>
    [...templateKeys.all, "detail", templateId] as const,
  sections: () => ["sections"] as const,
  sectionList: (pack: PackFilter) =>
    [...templateKeys.sections(), "list", pack] as const,
  section: (sectionId: string) =>
    [...templateKeys.sections(), "detail", sectionId] as const,
  pack: (packKind: DocumentPackKind) => ["pack", packKind] as const,
  letterhead: () => ["letterhead"] as const,
  quoteOptions: () => ["template-quotes"] as const,
  bookingOptions: () => ["template-bookings"] as const,
  quotePreview: (quoteId: string) => ["template-quote", quoteId] as const,
  bookingPreview: (bookingId: string) =>
    ["template-booking", bookingId] as const,
}
