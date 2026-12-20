import { PAGE_HEIGHT_MM, PAGE_MARGIN_MM } from "@workspace/documents"

export function CanvasPageGuides({
  pages,
  showBreaks,
}: {
  pages: number
  showBreaks: boolean
}) {
  return (
    <>
      {Array.from({ length: pages }, (_, index) => (
        <div
          key={index}
          className="pointer-events-none absolute inset-x-0"
          style={{
            top: `${index * PAGE_HEIGHT_MM}mm`,
            height: `${PAGE_HEIGHT_MM}mm`,
          }}
        >
          <div
            className="absolute inset-x-0 border-t border-dashed border-sky-400/70"
            style={{ top: `${PAGE_MARGIN_MM}mm` }}
          />
          <div
            className="absolute inset-x-0 border-b border-dashed border-sky-400/70"
            style={{ bottom: `${PAGE_MARGIN_MM}mm` }}
          />
          <div
            className="absolute inset-y-0 border-l border-dashed border-sky-400/70"
            style={{ left: `${PAGE_MARGIN_MM}mm` }}
          />
          <div
            className="absolute inset-y-0 border-r border-dashed border-sky-400/70"
            style={{ right: `${PAGE_MARGIN_MM}mm` }}
          />
          {showBreaks && index > 0 ? (
            <div className="absolute inset-x-0 top-0 border-t-2 border-sky-600" />
          ) : null}
          {showBreaks ? (
            <span className="absolute top-1.5 right-2 text-[10px] text-neutral-500">
              Page {index + 1}
            </span>
          ) : null}
        </div>
      ))}
    </>
  )
}
