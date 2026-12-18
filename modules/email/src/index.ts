export type {
  EmailAddress,
  EmailPort,
  SendEmailInput,
  SendEmailResult,
} from "./port"
export { EmailToken } from "./port"
export { MemoryEmailAdapter } from "./adapters/memory"
export { ResendEmailAdapter, type ResendEmailOptions } from "./adapters/resend"
export { EmailModule, type EmailModuleConfig } from "./provider"
export { AuditEmailSend } from "./audit-events"
