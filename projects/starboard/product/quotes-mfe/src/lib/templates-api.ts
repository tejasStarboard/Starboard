import { apiRequest } from "@workspace/api-client"
import type { DocumentTemplate } from "@workspace/documents"

export async function getDefaultTemplate(): Promise<DocumentTemplate | null> {
  const body = await apiRequest<{ item: DocumentTemplate | null }>(
    "/api/v1/quotes/templates/default"
  )
  return body.item
}
