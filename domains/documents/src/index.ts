export type {
  BindableRecord,
  DocumentBlock,
  DocumentBlockKind,
  DocumentBlockRepeat,
  DocumentChromeRole,
  DocumentPage,
  DocumentTemplate,
  LetterheadFields,
  TemplateDocument,
} from "./types"
export {
  A4_PAGE,
  DOCUMENT_BLOCK_KINDS,
  SNAP_MM,
  emptyDocument,
  snapMm,
} from "./types"
export {
  collectionRows,
  fieldPath,
  formatBindValue,
  isCustomerField,
  objectRow,
  readPath,
  resolveFieldValue,
  selectedFields,
} from "./resolve"
export { paletteFromPack, type PaletteItem } from "./palette"
export { seedFreightDocument, seedPackDocument } from "./seed"
export { DEFAULT_PROPOSAL_TERMS } from "./proposal-terms"
export {
  expandProposalBlocks,
  syncProposalCards,
  isProposalRole,
  proposalBlockSize,
  proposalPalette,
  PROPOSAL_ROLE_FIELDS,
  seedProposalBlocks,
  withProposalBlocks,
  type ProposalBlockRole,
} from "./proposal-blocks"
export {
  buildProposalModel,
  isProposalDocument,
  proposalSourceFromDetail,
  sampleProposalQuote,
  seedProposalDocument,
  type ProposalLetterhead,
  type ProposalModel,
  type ProposalPriceCard,
  type ProposalQuoteSource,
} from "./proposal"
