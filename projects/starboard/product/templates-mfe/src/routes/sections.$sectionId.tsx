import { createFileRoute } from "@tanstack/react-router"

import { SectionEditor } from "@/components/editor/section-editor"

export const Route = createFileRoute("/sections/$sectionId")({
  component: SectionEditorRoute,
})

function SectionEditorRoute() {
  const { sectionId } = Route.useParams()
  return <SectionEditor sectionId={sectionId} />
}
