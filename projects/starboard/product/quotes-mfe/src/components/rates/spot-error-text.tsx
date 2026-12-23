import { SPOT_EXTENSION_INSTALL_URL } from "@workspace/quotes/spot-link"

import { NO_EXTENSION } from "@/lib/spot-rate-state"

const STORE = "Chrome Web Store"

/** A search error, with the store linked when the extension is missing. */
export function SpotErrorText({ error }: { error: string }) {
  if (error !== NO_EXTENSION) return error
  const [before, after] = error.split(STORE)
  return (
    <>
      {before}
      <a
        href={SPOT_EXTENSION_INSTALL_URL}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-4 hover:text-foreground"
      >
        {STORE}
      </a>
      {after}
    </>
  )
}
