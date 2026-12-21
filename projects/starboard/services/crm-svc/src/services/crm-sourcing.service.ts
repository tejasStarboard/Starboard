import {
  FREIGHT_CRM_PACK_ID,
  emptyFreightRateRequestDetails,
  freightRateRequestDetailsSchema,
  readFreightRateRequestDetails,
  type CrmRateRequestRecord,
  type FreightRateCharge,
  type FreightRateRequestDetails,
} from "@workspace/crm"
import { isRateRequestStatus } from "@workspace/crm-kernel"

import { asJson, mapRateRequest } from "../crm-map"
import type { CrmSourcingDao } from "../dao/crm-sourcing.dao"
import {
  CrmServiceError,
  type CrmListQuery,
  type CrmWriteInput,
} from "./crm-error"
import type { CrmDirectoryService } from "./crm-directory.service"
import type { PackCatalogService } from "./pack-catalog.service"

export type RateReceiveInput = {
  buyAmount?: string | null
  currency?: string
  validFrom?: string | null
  validTo?: string | null
  charges?: FreightRateCharge[]
  notes?: string | null
}

export type RateApplyResult = {
  request: CrmRateRequestRecord
  option: {
    kind: "sourced"
    label: string
    vendorCompanyId: string | null
    vendorNameSnapshot: string | null
    carrierName: string | null
    origin: string | null
    destination: string | null
    currency: string
    charges: FreightRateCharge[]
    buyAmount: string | null
    equipment: string | null
  }
}

export class CrmSourcingService {
  constructor(
    private readonly sourcing: CrmSourcingDao,
    private readonly accounts: CrmDirectoryService,
    private readonly packs: PackCatalogService
  ) {}

  async listRateRequests(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    return (await this.sourcing.listRateRequests(orgId, query)).map(
      mapRateRequest
    )
  }

  async getRateRequest(
    orgId: string,
    id: string
  ): Promise<CrmRateRequestRecord> {
    const row = await this.sourcing.getRateRequest(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Rate request not found")
    return mapRateRequest(row)
  }

  async createRateRequest(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmRateRequestRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    let vendorName: string | null = null
    if (input.accountId) {
      const account = await this.accounts.getAccount(orgId, input.accountId)
      vendorName = account.name
    }
    const details = this.parseDetails({
      ...emptyFreightRateRequestDetails(),
      ...(typeof input.details === "object" && input.details
        ? input.details
        : {}),
      vendorNameSnapshot: vendorName,
    })
    const row = await this.sourcing.createRateRequest({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      accountId: input.accountId ?? null,
      quoteId: input.quoteId ?? null,
      name: input.name?.trim() || "Untitled rate request",
      status: this.parseStatus(input.status) ?? "draft",
      isActive: input.isActive ?? true,
      details: asJson(details),
    })
    return mapRateRequest(row)
  }

  async updateRateRequest(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmRateRequestRecord> {
    const current = await this.getRateRequest(orgId, id)
    const details =
      input.details === undefined
        ? undefined
        : this.parseDetails({
            ...readFreightRateRequestDetails(current.details),
            ...(typeof input.details === "object" && input.details
              ? input.details
              : {}),
          })
    const row = await this.sourcing.updateRateRequest(orgId, id, {
      accountId: input.accountId === undefined ? undefined : input.accountId,
      quoteId: input.quoteId === undefined ? undefined : input.quoteId,
      name: input.name?.trim() || undefined,
      status: this.parseStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: details ? asJson(details) : undefined,
    })
    if (!row) throw new CrmServiceError("not_found", "Rate request not found")
    return mapRateRequest(row)
  }

  async deactivateRateRequest(orgId: string, id: string): Promise<void> {
    await this.updateRateRequest(orgId, id, { isActive: false })
  }

  async markRequested(
    orgId: string,
    id: string
  ): Promise<CrmRateRequestRecord> {
    return this.updateRateRequest(orgId, id, { status: "requested" })
  }

  async receive(
    orgId: string,
    id: string,
    input: RateReceiveInput
  ): Promise<CrmRateRequestRecord> {
    const current = await this.getRateRequest(orgId, id)
    const details = readFreightRateRequestDetails(current.details)
    const charges =
      input.charges && input.charges.length > 0
        ? input.charges
        : input.buyAmount
          ? [defaultReceiveCharge(details, input)]
          : details.charges
    if (charges.length === 0) {
      throw new CrmServiceError(
        "invalid",
        "Capture a buy rate before receiving"
      )
    }
    const next: FreightRateRequestDetails = {
      ...details,
      currency: input.currency?.trim() || details.currency,
      buyAmount:
        input.buyAmount ?? details.buyAmount ?? charges[0]?.buyAmount ?? null,
      validFrom: input.validFrom ?? details.validFrom,
      validTo: input.validTo ?? details.validTo,
      charges,
      notes: input.notes ?? details.notes,
    }
    const row = await this.sourcing.updateRateRequest(orgId, id, {
      status: "received",
      details: asJson(this.parseDetails(next)),
    })
    if (!row) throw new CrmServiceError("not_found", "Rate request not found")
    return mapRateRequest(row)
  }

  async applyToQuote(
    orgId: string,
    id: string,
    quoteId?: string | null
  ): Promise<RateApplyResult> {
    const current = await this.getRateRequest(orgId, id)
    if (current.status !== "received" && current.status !== "applied") {
      throw new CrmServiceError(
        "invalid",
        "Receive the buy rate before applying it to a quote"
      )
    }
    const details = readFreightRateRequestDetails(current.details)
    const account = current.accountId
      ? await this.accounts.getAccount(orgId, current.accountId)
      : null
    const nextQuoteId = quoteId ?? current.quoteId
    if (!nextQuoteId) {
      throw new CrmServiceError("invalid", "Choose a quote to apply this rate")
    }
    const row = await this.sourcing.updateRateRequest(orgId, id, {
      quoteId: nextQuoteId,
      status: "applied",
    })
    if (!row) throw new CrmServiceError("not_found", "Rate request not found")
    return {
      request: mapRateRequest(row),
      option: {
        kind: "sourced",
        label: current.name,
        vendorCompanyId: account?.id ?? null,
        vendorNameSnapshot: details.vendorNameSnapshot || account?.name || null,
        carrierName:
          details.service === "carriage"
            ? (account?.name ?? details.vendorNameSnapshot)
            : null,
        origin: details.origin,
        destination: details.destination,
        currency: details.currency,
        charges: details.charges,
        buyAmount: details.buyAmount,
        equipment: details.equipment,
      },
    }
  }

  private parseDetails(value: unknown) {
    const parsed = freightRateRequestDetailsSchema.safeParse(value)
    if (!parsed.success) {
      throw new CrmServiceError("invalid", "Invalid rate request details")
    }
    return parsed.data
  }

  private parseStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isRateRequestStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown rate request status")
    }
    return value
  }
}

function defaultReceiveCharge(
  details: FreightRateRequestDetails,
  input: RateReceiveInput
): FreightRateCharge {
  const buyAmount = input.buyAmount?.trim() || "0"
  if (details.service === "origin" || details.service === "destination") {
    return {
      name:
        details.service === "origin"
          ? "Origin services"
          : "Destination services",
      kind: "accessorial",
      buyAmount,
      currency: input.currency || details.currency,
      quantity: "1",
      unit: details.equipment,
      calcMethod: "flat",
      isBaseFreight: false,
    }
  }
  return {
    name: "Ocean Freight",
    kind: "freight",
    buyAmount,
    currency: input.currency || details.currency,
    quantity: "1",
    unit: details.equipment,
    calcMethod: "per_unit",
    isBaseFreight: true,
  }
}
