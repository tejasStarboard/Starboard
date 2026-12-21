import { useLayoutEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

const MOBILE_QUERY = "(max-width: 767px)"

export function useMobileChromeViewport() {
  const [mobile, setMobile] = useState(
    () =>
      typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches
  )

  useLayoutEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)
    const sync = () => setMobile(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  return mobile
}

export const MOBILE_CHROME_BACK_ID = "mobile-chrome-back"
export const MOBILE_CHROME_TITLE_ID = "mobile-chrome-title"
export const MOBILE_CHROME_ACTIONS_ID = "mobile-chrome-actions"

function useMobileChromeSlots() {
  const [slots, setSlots] = useState<{
    back: HTMLElement | null
    title: HTMLElement | null
    actions: HTMLElement | null
  }>({ back: null, title: null, actions: null })

  useLayoutEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)

    const sync = () => {
      if (!media.matches) {
        setSlots({ back: null, title: null, actions: null })
        return
      }
      setSlots({
        back: document.getElementById(MOBILE_CHROME_BACK_ID),
        title: document.getElementById(MOBILE_CHROME_TITLE_ID),
        actions: document.getElementById(MOBILE_CHROME_ACTIONS_ID),
      })
    }

    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  return slots
}

export function MobileChromePortal({
  back,
  title,
  actions,
}: {
  back?: ReactNode
  title: ReactNode
  actions?: ReactNode
}) {
  const slots = useMobileChromeSlots()

  useLayoutEffect(() => {
    const title = slots.title
    if (!title) return
    title.dataset.mobileChromeReady = "true"
    const fallback = title.querySelector("[data-mobile-chrome-fallback]")
    if (fallback instanceof HTMLElement) fallback.hidden = true
    return () => {
      delete title.dataset.mobileChromeReady
      if (fallback instanceof HTMLElement) fallback.hidden = false
    }
  }, [slots.title])

  if (!slots.title) return null

  return (
    <>
      {back && slots.back
        ? createPortal(
            <div data-mobile-chrome-page="" className="flex items-center">
              {back}
            </div>,
            slots.back
          )
        : null}
      {createPortal(
        <div data-mobile-chrome-page="" className="flex min-w-0 items-center">
          {title}
        </div>,
        slots.title
      )}
      {actions && slots.actions
        ? createPortal(
            <div data-mobile-chrome-page="" className="flex items-center gap-1">
              {actions}
            </div>,
            slots.actions
          )
        : null}
    </>
  )
}
