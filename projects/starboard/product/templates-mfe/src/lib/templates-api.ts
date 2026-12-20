import { apiRequest } from "@workspace/api-client"
import type {
  DocumentPackKind,
  DocumentSection,
  DocumentTemplate,
  SectionDocument,
  TemplateDocument,
} from "@workspace/documents"
import type { PackCatalog } from "@workspace/quotes"

function packQuery(packKind: DocumentPackKind, packId?: string) {
  const params = new URLSearchParams({ packKind })
  if (packId) params.set("packId", packId)
  return `?${params.toString()}`
}

export async function getInstalledPack(
  packKind: DocumentPackKind
): Promise<PackCatalog> {
  const path =
    packKind === "booking"
      ? "/api/v1/bookings/packs/installed"
      : "/api/v1/quotes/packs/installed"
  return apiRequest<PackCatalog>(path)
}

export async function listTemplates(
  packKind: DocumentPackKind
): Promise<DocumentTemplate[]> {
  const body = await apiRequest<{ items: DocumentTemplate[] }>(
    `/api/v1/quotes/templates${packQuery(packKind)}`
  )
  return body.items
}

export async function getTemplate(id: string): Promise<DocumentTemplate> {
  return apiRequest<DocumentTemplate>(`/api/v1/quotes/templates/${id}`)
}

export async function getDefaultTemplate(
  packKind: DocumentPackKind = "quote"
): Promise<DocumentTemplate | null> {
  const body = await apiRequest<{ item: DocumentTemplate | null }>(
    `/api/v1/quotes/templates/default${packQuery(packKind)}`
  )
  return body.item
}

export async function createTemplate(input: {
  name: string
  packKind: DocumentPackKind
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

export async function listSections(
  packKind: DocumentPackKind
): Promise<DocumentSection[]> {
  const body = await apiRequest<{ items: DocumentSection[] }>(
    `/api/v1/quotes/templates/sections${packQuery(packKind)}`
  )
  return body.items
}

export async function getSection(id: string): Promise<DocumentSection> {
  return apiRequest<DocumentSection>(`/api/v1/quotes/templates/sections/${id}`)
}

export async function createSection(input: {
  name: string
  collectionKey: string
  packKind: DocumentPackKind
}): Promise<DocumentSection> {
  return apiRequest<DocumentSection>("/api/v1/quotes/templates/sections", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function updateSection(
  id: string,
  input: { name?: string; document?: SectionDocument }
): Promise<DocumentSection> {
  return apiRequest<DocumentSection>(
    `/api/v1/quotes/templates/sections/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  )
}

export async function deleteSection(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/v1/quotes/templates/sections/${id}`, {
    method: "DELETE",
  })
}
