import { Link } from "@tanstack/react-router"
import { ReceiptIcon } from "@phosphor-icons/react"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"

type QuotesTopBarProps = {
  /** Current (leaf) crumb — omit on the quotes list. */
  current?: {
    label: string
    className?: string
  }
  trailing?: React.ReactNode
  className?: string
}

export function QuotesTopBar({
  current,
  trailing,
  className,
}: QuotesTopBarProps) {
  return (
    <RemoteTopBar
      icon={<ReceiptIcon />}
      rootLabel="Quotes"
      rootLink={<Link to="/" />}
      current={current}
      trailing={trailing}
      className={className}
    />
  )
}
