import type { Container, ModuleProvider } from "@workspace/module-kit"

import { VercelAiAdapter } from "./adapters/vercel-ai"
import { AiToken, type AiPort } from "./port"

export type AiModuleConfig = {
  provider: "vercel-ai"
}

export class AiModule implements ModuleProvider {
  constructor(
    private readonly _config: AiModuleConfig = { provider: "vercel-ai" }
  ) {}

  create(): AiPort {
    return new VercelAiAdapter()
  }

  register(container: Container): void {
    container.bind(AiToken, this.create())
  }
}
