import {
  Avatar,
  AvatarFallback,
} from "@workspace/ui/components/avatar"
import { cn } from "@workspace/ui/lib/utils"

import { ownerInitials } from "@/lib/quote-display"

const AVATAR_TONES = [
  "bg-amber-600/85 text-white",
  "bg-sky-600/85 text-white",
  "bg-violet-600/85 text-white",
  "bg-emerald-600/85 text-white",
  "bg-rose-600/85 text-white",
  "bg-orange-600/85 text-white",
  "bg-teal-600/85 text-white",
  "bg-indigo-600/85 text-white",
] as const

function toneForName(name: string | null | undefined): string {
  const trimmed = name?.trim()
  if (!trimmed) return "bg-muted text-muted-foreground"
  let hash = 0
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash + trimmed.charCodeAt(i) * (i + 1)) % AVATAR_TONES.length
  }
  return AVATAR_TONES[hash] ?? AVATAR_TONES[0]!
}

type QuoteOwnerAvatarProps = {
  name: string | null | undefined
  size?: "default" | "sm" | "lg"
  className?: string
}

export function QuoteOwnerAvatar({
  name,
  size = "sm",
  className,
}: QuoteOwnerAvatarProps) {
  const label = name?.trim() || "Unassigned"
  return (
    <Avatar
      size={size}
      className={cn(toneForName(name), className)}
      title={label}
      aria-label={label}
    >
      <AvatarFallback className="bg-transparent text-inherit">
        {ownerInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
