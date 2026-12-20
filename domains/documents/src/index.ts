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
export type {
  CanvasDocument,
  CanvasNode,
  CanvasNodeKind,
  CanvasShape,
  DocumentPackKind,
  DocumentSection,
  NodeStyle,
  SectionDocument,
  BlendMode,
  StrokeAlign,
  StrokeCap,
  StrokeStyle,
  ValueFormat,
} from "./canvas-types"
export {
  BLEND_MODES,
  CANVAS_NODE_KINDS,
  CANVAS_SHAPES,
  DEFAULT_NODE_STYLE,
  PACK_KINDS,
  STROKE_ALIGNS,
  STROKE_CAPS,
  STROKE_STYLES,
  VALUE_FORMATS,
  emptyCanvasDocument,
  isCanvasDocument,
  newNodeId,
  resolvedNodeStyle,
} from "./canvas-types"
export {
  connectorCatalog,
  collectionKeys,
  findConnector,
  rowConnectors,
  type DataConnector,
} from "./connectors"
export {
  formatConnectorValue,
  resolveConnector,
  resolveConnectorId,
} from "./bind"
export { createCanvasNode, createShapeNode } from "./node-factory"
export {
  ancestorChain,
  deleteNodeTrees,
  groupSelectedNodes,
  moveNodeTree,
  nextNodeInDirection,
  refreshGroupBounds,
  selectableTarget,
  ungroupNode,
  type CanvasDirection,
} from "./canvas-groups"
export { layoutCanvasPages, sectionHeight } from "./canvas-layout"
export {
  PAGE_HEIGHT_MM,
  PAGE_MARGIN_MM,
  PAGE_WIDTH_MM,
  canvasPageCount,
  continuousPageY,
  localPageY,
  migrateCanvasDocument,
  pageForY,
  pageIndexForY,
} from "./canvas-flow"
export {
  defaultSectionSeeds,
  missingDefaultSectionSeeds,
  seedBookingCanvasDocument,
  seedQuoteCanvasDocument,
  seedSectionDocument,
} from "./seed-canvas"
export { asCanvasDocument, canvasTemplateDocument } from "./document-parse"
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
  formatProposalMoney,
  proposalBindFields,
  proposalEquipmentRows,
  proposalPriceRows,
  type ProposalBindSource,
} from "./proposal-bind"
export {
  seedStarboardProposalDocument,
  seedStarboardProposalSections,
} from "./seed-starboard-proposal"
export { seedStarboardPriceSection } from "./seed-starboard-price"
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
