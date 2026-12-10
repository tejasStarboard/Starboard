import { defineAuditedEvent } from "@workspace/audit"

/** `@AuditAiChat({ getMetadata, when })` — action/resource are fixed here. */
export const AuditAiChat = defineAuditedEvent({
  action: "ai.chat",
  resource: "ai",
})
