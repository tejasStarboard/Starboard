import { Client } from "@elastic/elasticsearch"
import type { JsonObject } from "@workspace/module-kit"

import type { SearchHit, SearchPort, SearchQuery, SearchResult } from "../port"

export type ElasticsearchSearchOptions = {
  url: string
  apiKey?: string
}

export class ElasticsearchSearchAdapter implements SearchPort {
  readonly #client: Client

  constructor(options: ElasticsearchSearchOptions) {
    this.#client = new Client({
      node: options.url,
      ...(options.apiKey ? { auth: { apiKey: options.apiKey } } : {}),
    })
  }

  async search(input: SearchQuery): Promise<SearchResult> {
    const limit = input.limit ?? 20
    const res = await this.#client.search({
      index: input.index,
      size: limit,
      query: input.query.trim()
        ? { query_string: { query: input.query } }
        : { match_all: {} },
    })
    const hits: SearchHit[] = (res.hits.hits ?? []).map((hit) => ({
      id: String(hit._id ?? ""),
      score: typeof hit._score === "number" ? hit._score : undefined,
      source: (hit._source ?? {}) as JsonObject,
    }))
    const total =
      typeof res.hits.total === "number"
        ? res.hits.total
        : (res.hits.total?.value ?? hits.length)
    return { hits, total }
  }

  async indexDocument(input: {
    index: string
    id: string
    document: JsonObject
  }): Promise<void> {
    await this.#client.index({
      index: input.index,
      id: input.id,
      document: input.document,
      refresh: true,
    })
  }
}
