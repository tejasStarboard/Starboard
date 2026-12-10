import type {
  AiChatMessage,
  AiChatResult,
  AiService,
} from "../services/ai.service"

export class AiManager {
  constructor(private readonly aiService: AiService) {}

  chat(messages: AiChatMessage[]): Promise<AiChatResult> {
    return this.aiService.chat(messages)
  }
}
