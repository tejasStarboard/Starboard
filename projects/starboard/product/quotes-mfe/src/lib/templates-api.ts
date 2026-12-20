import { apiRequest } from "@workspace/api-client"
import type { DocumentSection, DocumentTemplate } from "@workspace/documents"

export async function getDefaultTemplate(): Promise<DocumentTemplate | null> {
  const body = await apiRequest<{ item: DocumentTemplate | null }>(
    "/api/v1/quotes/templates/default?packKind=quote"
  )
  return body.item
}

export async function listSections(): Promise<DocumentSection[]> {
  const body = await apiRequest<{ items: DocumentSection[] }>(
    "/api/v1/quotes/templates/sections?packKind=quote"
  )
  return body.items
}
