import type { LetterheadFields } from "@workspace/documents"

const COUNTRIES = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "GB", label: "United Kingdom" },
  { value: "NL", label: "Netherlands" },
  { value: "DE", label: "Germany" },
  { value: "SG", label: "Singapore" },
  { value: "IN", label: "India" },
  { value: "AU", label: "Australia" },
] as const

function countryLabel(code: string) {
  return COUNTRIES.find((item) => item.value === code)?.label ?? code
}

function displayWebsite(website: string) {
  return website
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/$/, "")
}

function joinParts(parts: Array<string | null | undefined>, separator: string) {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(separator)
}

function initialsFrom(name: string) {
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase()
  }
  return (parts[0] ?? name).slice(0, 2).toUpperCase() || "?"
}

export function DocumentLetterhead({
  letterhead,
}: {
  letterhead: LetterheadFields
}) {
  const displayName = letterhead.name.trim() || "Company"
  const brand = displayName.toUpperCase()
  const initials = initialsFrom(displayName)
  const addressLine = joinParts(
    [letterhead.addressLine1, letterhead.addressLine2],
    ", "
  )
  const cityState = joinParts([letterhead.city, letterhead.state], ", ")
  const countryZip = joinParts(
    [countryLabel(letterhead.country.trim() || "US"), letterhead.zip],
    " "
  )
  const website = displayWebsite(letterhead.website)
  const phone = letterhead.phone.trim()

  return (
    <div className="grid h-full grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-3 border border-black px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        {letterhead.logoUrl ? (
          <img
            src={letterhead.logoUrl}
            alt=""
            className="size-8 shrink-0 object-contain"
          />
        ) : (
          <span className="flex size-8 shrink-0 items-center justify-center bg-neutral-100 text-[10px] font-semibold text-neutral-600">
            {initials}
          </span>
        )}
        <p className="truncate text-xs font-bold tracking-wide text-black uppercase">
          {brand}
        </p>
      </div>

      <div className="min-w-0 space-y-0.5 text-center text-[10px] leading-snug text-black">
        <p className="font-medium">{displayName}</p>
        {addressLine ? <p>{addressLine}</p> : null}
        {cityState ? <p>{cityState}</p> : null}
        {countryZip ? <p>{countryZip}</p> : null}
      </div>

      <div className="min-w-0 space-y-0.5 text-right text-[10px] leading-snug text-black">
        {website ? <p className="truncate">{website}</p> : null}
        {phone ? <p>{phone}</p> : null}
      </div>
    </div>
  )
}
