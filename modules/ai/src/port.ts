import { streamText, type LanguageModel } from "ai"
import { InjectionToken } from "@workspace/module-kit"

export type AiChatMessage = {
  role: "system" | "user" | "assistant"
  content: string
}

export interface AiPort {
  generate(input: {
    model: LanguageModel
    messages: AiChatMessage[]
  }): Promise<{ text: string }>
  stream(input: {
    model: LanguageModel
    messages: AiChatMessage[]
  }): ReturnType<typeof streamText>
}

export const AiToken = new InjectionToken<AiPort>("AiPort")
