import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "cn"

export function FitWidth({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [height, setHeight] = useState<number>()
  const [offsetX, setOffsetX] = useState(0)

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return

    const update = () => {
      const available = outer.clientWidth
      const natural = inner.scrollWidth
      const next = natural > 0 ? Math.min(1, available / natural) : 1
      setScale(next)
      setHeight(inner.offsetHeight * next)
      setOffsetX(Math.max(0, (available - natural * next) / 2))
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])

  const fitted = scale < 1

  return (
    <div
      ref={outerRef}
      className={cn(
        "w-full overflow-hidden print:h-auto! print:overflow-visible",
        className
      )}
      style={fitted ? { height } : undefined}
    >
      <div
        ref={innerRef}
        className="origin-top-left print:transform-none!"
        style={
          fitted
            ? {
                transform: `translateX(${offsetX}px) scale(${scale})`,
                width: "max-content",
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  )
}
