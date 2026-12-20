import type { TemplateDocument } from "@workspace/documents"

import type { DocumentTemplateService } from "../services/document-template.service"

export class DocumentTemplateManager {
  constructor(private readonly service: DocumentTemplateService) {}

  list(orgId: string, packKind?: string, packId?: string) {
    return this.service.list(orgId, packKind, packId)
  }

  get(orgId: string, id: string) {
    return this.service.get(orgId, id)
  }

  getDefault(orgId: string, packKind?: string, packId?: string) {
    return this.service.getDefault(orgId, packKind, packId)
  }

  create(
    orgId: string,
    input: {
      name: string
      packKind?: string
      packId?: string
      document?: TemplateDocument
    }
  ) {
    return this.service.create(orgId, input)
  }

  update(
    orgId: string,
    id: string,
    input: { name?: string; document?: TemplateDocument }
  ) {
    return this.service.update(orgId, id, input)
  }

  duplicate(orgId: string, id: string) {
    return this.service.duplicate(orgId, id)
  }

  markDefault(orgId: string, id: string) {
    return this.service.markDefault(orgId, id)
  }

  remove(orgId: string, id: string) {
    return this.service.remove(orgId, id)
  }
}
