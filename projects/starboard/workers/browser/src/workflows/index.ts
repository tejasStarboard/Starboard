/**
 * Register durable workflows for this worker fleet before DBOS.launch().
 * Gateway / quotes-svc / email-sync-svc enqueue via JobsPort (memory or DBOS client).
 */
export function registerWorkflows(): void {
  // Product workflows: DBOS.registerWorkflow(EMAIL_EXTRACT_WORKFLOW | QUOTE_PDF_WORKFLOW)
  // here before launchDbOsRuntime() when JOBS_PROVIDER=dbos and production
  // Graph/PDF renderers are ready.
}

export {
  EMAIL_EXTRACT_WORKFLOW,
  type EmailExtractPayload,
} from "./email-extract"
export { QUOTE_PDF_WORKFLOW, type QuotePdfPayload } from "./quote-pdf"
