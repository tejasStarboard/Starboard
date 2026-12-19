import type { EntityHistoryPort } from "@workspace/audit"
import type { Db } from "@workspace/db"

import { QuoteBookingDao } from "./quote-booking.dao"
import { QuoteHistoryDao } from "./quote-history.dao"
import { QuoteLifecycleDao } from "./quote-lifecycle.dao"
import { QuoteListDao } from "./quote-list.dao"
import { QuoteMetaDao } from "./quote-meta.dao"
import { QuoteReadDao } from "./quote-read.dao"
import { QuoteReviseDao } from "./quote-revise.dao"
import { QuoteWriteDao } from "./quote-write.dao"
import { QuoteStore } from "./quote-store"
import type {
  ApplyPricingTierInput,
  BookingRequestRecord,
  CreateBookingRequestInput,
  CreateDraftInput,
  QuoteDetail,
  QuoteEventRecord,
  QuoteHistoryRecord,
  QuoteListFilters,
  QuoteListResult,
  QuoteMeta,
  QuoteOwnerOption,
  RestoreHistoryInput,
  ReviseQuoteInput,
  SaveDraftInput,
  SendQuoteInput,
  SetOutcomeInput,
  SetOwnerInput,
  SetStatusInput,
} from "./quote.types"

export type {
  ApplyOfferInput,
  ApplyPricingTierInput,
  BookingRequestLineRecord,
  BookingRequestRecord,
  CargoRecord,
  CargoWrite,
  ChargeLineRecord,
  ChargeLineWrite,
  CreateBookingRequestInput,
  CreateDraftInput,
  ExportPdfResult,
  LaneRecord,
  LaneWrite,
  LegAirRecord,
  LegAirWrite,
  LegCartageRecord,
  LegCartageWrite,
  LegFclRecord,
  LegFclWrite,
  LegRecord,
  LegWrite,
  QuoteDetail,
  QuoteEventRecord,
  QuoteHeader,
  QuoteHistoryRecord,
  QuoteListFilters,
  QuoteListItem,
  QuoteListResult,
  QuoteMeta,
  QuoteOwnerOption,
  RestoreHistoryInput,
  ReviseQuoteInput,
  RfqRecord,
  SaveDraftInput,
  SendQuoteInput,
  SetOutcomeInput,
  SetOwnerInput,
  SetStatusInput,
} from "./quote.types"

export interface QuoteDao {
  listByOrg(orgId: string, filters?: QuoteListFilters): Promise<QuoteListResult>
  listOwners(orgId: string): Promise<QuoteOwnerOption[]>
  listMeta(orgId: string): Promise<QuoteMeta>
  getDetail(orgId: string, quoteId: string): Promise<QuoteDetail | null>
  createDraft(input: CreateDraftInput): Promise<QuoteDetail>
  saveDraft(input: SaveDraftInput): Promise<QuoteDetail>
  send(input: SendQuoteInput): Promise<QuoteDetail>
  setOutcome(input: SetOutcomeInput): Promise<QuoteDetail>
  setStatus(input: SetStatusInput): Promise<QuoteDetail>
  setOwner(input: SetOwnerInput): Promise<QuoteDetail>
  applyPricingTier(input: ApplyPricingTierInput): Promise<QuoteDetail>
  revise(input: ReviseQuoteInput): Promise<QuoteDetail>
  listEvents(orgId: string, quoteId: string): Promise<QuoteEventRecord[]>
  listHistory(orgId: string, quoteId: string): Promise<QuoteHistoryRecord[]>
  getHistoryAt(
    orgId: string,
    quoteId: string,
    historyId: string
  ): Promise<QuoteDetail>
  restoreHistory(input: RestoreHistoryInput): Promise<QuoteDetail>
  createBookingRequest(
    input: CreateBookingRequestInput
  ): Promise<BookingRequestRecord>
  listBookingRequests(
    orgId: string,
    quoteId: string
  ): Promise<BookingRequestRecord[]>
  getLatestQuoteSend(
    orgId: string,
    quoteId: string
  ): Promise<{ id: string; pdfStorageKey: string | null } | null>
  setPdfStorageKey(input: {
    orgId: string
    quoteId: string
    quoteSendId: string
    storageKey: string
  }): Promise<{ quoteSendId: string }>
}

export {
  QuoteInvalidTransitionError,
  QuoteNotEditableError,
  QuoteNotFoundError,
} from "./quote.errors"

export const QuoteDao = class implements QuoteDao {
  private readonly listDao: QuoteListDao
  private readonly metaDao: QuoteMetaDao
  private readonly readDao: QuoteReadDao
  private readonly writeDao: QuoteWriteDao
  private readonly lifecycleDao: QuoteLifecycleDao
  private readonly reviseDao: QuoteReviseDao
  private readonly historyDao: QuoteHistoryDao
  private readonly bookingDao: QuoteBookingDao

  constructor(db: Db, history: EntityHistoryPort) {
    const store = new QuoteStore(db, history)
    this.listDao = new QuoteListDao(db)
    this.metaDao = new QuoteMetaDao(db)
    this.readDao = new QuoteReadDao(store)
    this.writeDao = new QuoteWriteDao(store)
    this.lifecycleDao = new QuoteLifecycleDao(store)
    this.reviseDao = new QuoteReviseDao(store)
    this.historyDao = new QuoteHistoryDao(store)
    this.bookingDao = new QuoteBookingDao(store)
  }

  listByOrg(
    orgId: string,
    filters?: QuoteListFilters
  ): Promise<QuoteListResult> {
    return this.listDao.listByOrg(orgId, filters)
  }

  listOwners(orgId: string): Promise<QuoteOwnerOption[]> {
    return this.listDao.listOwners(orgId)
  }

  async listMeta(orgId: string): Promise<QuoteMeta> {
    const [owners, customers, labels] = await Promise.all([
      this.listDao.listOwners(orgId),
      this.metaDao.listCustomers(orgId),
      this.metaDao.listLabels(orgId),
    ])
    return { owners, customers, labels }
  }

  getDetail(orgId: string, quoteId: string): Promise<QuoteDetail | null> {
    return this.readDao.getDetail(orgId, quoteId)
  }

  createDraft(input: CreateDraftInput): Promise<QuoteDetail> {
    return this.writeDao.createDraft(input)
  }

  saveDraft(input: SaveDraftInput): Promise<QuoteDetail> {
    return this.writeDao.saveDraft(input)
  }

  send(input: SendQuoteInput): Promise<QuoteDetail> {
    return this.writeDao.send(input)
  }

  setOutcome(input: SetOutcomeInput): Promise<QuoteDetail> {
    return this.lifecycleDao.setOutcome(input)
  }

  setStatus(input: SetStatusInput): Promise<QuoteDetail> {
    return this.lifecycleDao.setStatus(input)
  }

  setOwner(input: SetOwnerInput): Promise<QuoteDetail> {
    return this.lifecycleDao.setOwner(input)
  }

  applyPricingTier(input: ApplyPricingTierInput): Promise<QuoteDetail> {
    return this.lifecycleDao.applyPricingTier(input)
  }

  revise(input: ReviseQuoteInput): Promise<QuoteDetail> {
    return this.reviseDao.revise(input)
  }

  listEvents(orgId: string, quoteId: string): Promise<QuoteEventRecord[]> {
    return this.readDao.listEvents(orgId, quoteId)
  }

  listHistory(
    orgId: string,
    quoteId: string
  ): Promise<QuoteHistoryRecord[]> {
    return this.historyDao.listHistory(orgId, quoteId)
  }

  getHistoryAt(
    orgId: string,
    quoteId: string,
    historyId: string
  ): Promise<QuoteDetail> {
    return this.historyDao.getHistoryAt(orgId, quoteId, historyId)
  }

  restoreHistory(input: RestoreHistoryInput): Promise<QuoteDetail> {
    return this.historyDao.restoreHistory(input)
  }

  createBookingRequest(
    input: CreateBookingRequestInput
  ): Promise<BookingRequestRecord> {
    return this.bookingDao.createBookingRequest(input)
  }

  listBookingRequests(
    orgId: string,
    quoteId: string
  ): Promise<BookingRequestRecord[]> {
    return this.bookingDao.listBookingRequests(orgId, quoteId)
  }

  getLatestQuoteSend(
    orgId: string,
    quoteId: string
  ): Promise<{ id: string; pdfStorageKey: string | null } | null> {
    return this.bookingDao.getLatestQuoteSend(orgId, quoteId)
  }

  setPdfStorageKey(input: {
    orgId: string
    quoteId: string
    quoteSendId: string
    storageKey: string
  }): Promise<{ quoteSendId: string }> {
    return this.bookingDao.setPdfStorageKey(input)
  }
}
