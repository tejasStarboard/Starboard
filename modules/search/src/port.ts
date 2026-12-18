import { InjectionToken, type JsonObject } from "@workspace/module-kit"

export type SearchHit = {
  id: string
  score?: number
  source: JsonObject
}

export type SearchQuery = {
  index: string
  query: string
  limit?: number
}

export type SearchResult = {
  hits: SearchHit[]
  total: number
}

export interface SearchPort {
  search(input: SearchQuery): Promise<SearchResult>
  indexDocument(input: {
    index: string
    id: string
    document: JsonObject
  }): Promise<void>
}

export const SearchToken = new InjectionToken<SearchPort>("SearchPort")
