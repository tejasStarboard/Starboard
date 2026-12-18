import { AuditAiChat } from "@workspace/ai"
import { type Auditable, type AuditPort } from "@workspace/audit"
import type { ServerEnv } from "@workspace/config"

export type AiChatMessage = {
  role: "system" | "user" | "assistant"
  content: string
}

export type AiChatResult =
  | { kind: "stub"; text: string; stub: true }
  | { kind: "not_wired"; error: "model_not_wired"; hint: string }

export class AiService implements Auditable {
  constructor(
    private readonly env: ServerEnv,
    readonly audit: AuditPort
  ) {}

  @AuditAiChat({
    getMetadata: ([messages]) => ({
      messageCount: (messages as AiChatMessage[]).length,
    }),
    when: (_args, result) => result.kind !== "stub",
  })
  async chat(_messages: AiChatMessage[]): Promise<AiChatResult> {
    if (!this.env.AI_GATEWAY_API_KEY) {
      return {
        kind: "stub",
        text: "AI gateway is not configured. Set AI_GATEWAY_API_KEY to enable Vercel AI Gateway.",
        stub: true,
      }
    }

    return {
      kind: "not_wired",
      error: "model_not_wired",
      hint: "Inject a LanguageModel into VercelAiAdapter.generate from your client project",
    }
  }
}
