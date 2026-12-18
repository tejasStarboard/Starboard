import type { Container, ModuleProvider } from "@workspace/module-kit"

import {
  ElasticsearchSearchAdapter,
  type ElasticsearchSearchOptions,
} from "./adapters/elasticsearch"
import { MemorySearchAdapter } from "./adapters/memory"
import { SearchToken, type SearchPort } from "./port"

export type SearchModuleConfig =
  | { provider: "memory" }
  | ({ provider: "elasticsearch" } & ElasticsearchSearchOptions)

export class SearchModule implements ModuleProvider {
  constructor(private readonly config: SearchModuleConfig) {}

  create(): SearchPort {
    if (this.config.provider === "elasticsearch") {
      return new ElasticsearchSearchAdapter({
        url: this.config.url,
        apiKey: this.config.apiKey,
      })
    }
    return new MemorySearchAdapter()
  }

  register(container: Container): void {
    container.bind(SearchToken, this.create())
  }
}
