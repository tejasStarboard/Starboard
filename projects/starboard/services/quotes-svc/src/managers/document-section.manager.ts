import type { SectionDocument } from "@workspace/documents"

import type { DocumentSectionService } from "../services/document-section.service"

export class DocumentSectionManager {
  constructor(private readonly service: DocumentSectionService) {}

  list(orgId: string, packKind?: string, packId?: string) {
    return this.service.list(orgId, packKind, packId)
  }

  get(orgId: string, id: string) {
    return this.service.get(orgId, id)
  }

  create(
    orgId: string,
    input: {
      name: string
      collectionKey: string
      packKind?: string
      packId?: string
      document?: SectionDocument
    }
  ) {
    return this.service.create(orgId, input)
  }

  update(
    orgId: string,
    id: string,
    input: { name?: string; document?: SectionDocument }
  ) {
    return this.service.update(orgId, id, input)
  }

  remove(orgId: string, id: string) {
    return this.service.remove(orgId, id)
  }
}
