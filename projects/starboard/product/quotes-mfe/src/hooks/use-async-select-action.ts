import { useState } from "react"

export function useAsyncSelectAction() {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  function run(action: () => void | Promise<void>) {
    setPending(true)
    setOpen(false)
    void Promise.resolve(action()).finally(() => setPending(false))
  }

  return { open, setOpen, pending, run }
}
