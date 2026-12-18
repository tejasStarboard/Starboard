import type { JsonObject } from "@workspace/module-kit"

import type { SearchHit, SearchPort, SearchQuery, SearchResult } from "../port"

/** In-memory index for local stubs. */
export class MemorySearchAdapter implements SearchPort {
  readonly #docs = new Map<string, Map<string, JsonObject>>()

  async search(input: SearchQuery): Promise<SearchResult> {
    const index = this.#docs.get(input.index)
    if (!index) return { hits: [], total: 0 }

    const q = input.query.trim().toLowerCase()
    const hits: SearchHit[] = []
    for (const [id, source] of index) {
      const hay = JSON.stringify(source).toLowerCase()
      if (!q || hay.includes(q)) {
        hits.push({ id, source, score: 1 })
      }
    }
    const limit = input.limit ?? 20
    return { hits: hits.slice(0, limit), total: hits.length }
  }

  async indexDocument(input: {
    index: string
    id: string
    document: JsonObject
  }): Promise<void> {
    let index = this.#docs.get(input.index)
    if (!index) {
      index = new Map()
      this.#docs.set(input.index, index)
    }
    index.set(input.id, input.document)
  }
}
