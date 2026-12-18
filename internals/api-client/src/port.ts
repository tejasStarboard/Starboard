import { InjectionToken } from "@workspace/module-kit"

export type ChatMessage = {
  role: string
  content: string
}

export type HealthResponse = {
  ok: boolean
}

export type ChatResponse = {
  text?: string
  stub?: boolean
}

/** Product SDK surface product shell/remotes use against the gateway. */
export interface ApiClientPort {
  health(): Promise<HealthResponse>
  chat(messages: ChatMessage[]): Promise<ChatResponse>
}

export const ApiClientToken = new InjectionToken<ApiClientPort>("ApiClientPort")
