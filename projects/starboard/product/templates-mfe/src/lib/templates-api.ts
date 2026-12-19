import { apiRequest } from "@workspace/api-client"
import type { DocumentTemplate, TemplateDocument } from "@workspace/documents"
import type { PackCatalog } from "@workspace/quotes"

export async function getInstalledPack(): Promise<PackCatalog> {
  return apiRequest<PackCatalog>("/api/v1/quotes/packs/installed")
}

export async function listTemplates(
  packId?: string
): Promise<DocumentTemplate[]> {
  const query = packId ? `?packId=${encodeURIComponent(packId)}` : ""
  const body = await apiRequest<{ items: DocumentTemplate[] }>(
    `/api/v1/quotes/templates${query}`
  )
  return body.items
}

export async function getTemplate(id: string): Promise<DocumentTemplate> {
  return apiRequest<DocumentTemplate>(`/api/v1/quotes/templates/${id}`)
}

export async function getDefaultTemplate(
  packId?: string
): Promise<DocumentTemplate | null> {
  const query = packId ? `?packId=${encodeURIComponent(packId)}` : ""
  const body = await apiRequest<{ item: DocumentTemplate | null }>(
    `/api/v1/quotes/templates/default${query}`
  )
  return body.item
}

export async function createTemplate(input: {
  name: string
  packId?: string
}): Promise<DocumentTemplate> {
  return apiRequest<DocumentTemplate>("/api/v1/quotes/templates", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function updateTemplate(
  id: string,
  input: { name?: string; document?: TemplateDocument }
): Promise<DocumentTemplate> {
  return apiRequest<DocumentTemplate>(`/api/v1/quotes/templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export async function duplicateTemplate(id: string): Promise<DocumentTemplate> {
  return apiRequest<DocumentTemplate>(
    `/api/v1/quotes/templates/${id}/duplicate`,
    { method: "POST" }
  )
}

export async function markDefaultTemplate(
  id: string
): Promise<DocumentTemplate> {
  return apiRequest<DocumentTemplate>(
    `/api/v1/quotes/templates/${id}/default`,
    {
      method: "POST",
    }
  )
}

export async function deleteTemplate(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/v1/quotes/templates/${id}`, {
    method: "DELETE",
  })
}
