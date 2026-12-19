import { createFileRoute } from "@tanstack/react-router"

import { TemplateEditor } from "@/components/editor/template-editor"

export const Route = createFileRoute("/$templateId")({
  component: TemplateEditorRoute,
})

function TemplateEditorRoute() {
  const { templateId } = Route.useParams()
  return <TemplateEditor templateId={templateId} />
}
