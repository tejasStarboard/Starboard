export class CrmServiceError extends Error {
  constructor(
    readonly code: "not_found" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "CrmServiceError"
  }
}

export type CrmListQuery = {
  q?: string
  status?: string
  role?: string
  accountId?: string
  parentKind?: string
  parentId?: string
  includeInactive?: boolean
}

export type CrmWriteInput = {
  name?: string
  status?: string
  isActive?: boolean
  details?: unknown
  accountId?: string | null
  contactId?: string | null
  email?: string | null
  phone?: string | null
  companyName?: string | null
  kind?: string
  subject?: string
  body?: string | null
  parentKind?: string
  parentId?: string
  dueAt?: string | null
  completedAt?: string | null
  stage?: string
  amount?: string | null
  currency?: string
  quoteId?: string | null
}
