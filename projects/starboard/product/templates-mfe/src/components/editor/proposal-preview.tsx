import { useLayoutEffect, useRef, useState, type ReactNode } from "react"

const PAGE_WIDTH_PX = 210 * (96 / 25.4)

export function ProposalPreview({ children }: { children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const update = () => {
      const available = Math.max(frame.clientWidth - 32, 240)
      setScale(Math.min(1, available / PAGE_WIDTH_PX))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={frameRef} className="flex justify-center overflow-auto px-4 py-6">
      <div
        style={{
          width: PAGE_WIDTH_PX * scale,
          height: "auto",
        }}
      >
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            width: PAGE_WIDTH_PX,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
