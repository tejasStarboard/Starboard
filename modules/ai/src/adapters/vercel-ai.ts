import { generateText, streamText, type LanguageModel } from "ai"

import type { AiChatMessage, AiPort } from "../port"

/** Vercel AI SDK adapter — model instances are injected per call (DIP). */
export class VercelAiAdapter implements AiPort {
  async generate(input: {
    model: LanguageModel
    messages: AiChatMessage[]
  }): Promise<{ text: string }> {
    const result = await generateText({
      model: input.model,
      messages: input.messages,
    })
    return { text: result.text }
  }

  stream(input: {
    model: LanguageModel
    messages: AiChatMessage[]
  }): ReturnType<typeof streamText> {
    return streamText({
      model: input.model,
      messages: input.messages,
    })
  }
}
