import type { CompanySettings } from "@/lib/settings-schemas"
import { initialsFrom } from "@/lib/image-upload"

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

export const COMPANY_COUNTRIES = COUNTRIES

export function CompanyDocumentHeader({
  values,
  fallbackName,
  logoUrl,
}: {
  values: CompanySettings
  fallbackName: string
  logoUrl: string | null
}) {
  const displayName = values.name.trim() || fallbackName
  const brand = displayName.toUpperCase()
  const initials = initialsFrom(displayName)
  const addressLine = joinParts(
    [values.addressLine1, values.addressLine2],
    ", "
  )
  const cityState = joinParts([values.city, values.state], ", ")
  const countryZip = joinParts(
    [countryLabel(values.country), values.zip],
    " "
  )
  const website = displayWebsite(values.website)
  const phone = values.phone.trim()

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">Document Header</p>
      <div className="grid grid-cols-1 items-center gap-6 border border-foreground/80 px-5 py-6 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)] sm:gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt=""
              className="size-9 shrink-0 object-contain"
            />
          ) : (
            <span className="flex size-9 shrink-0 items-center justify-center bg-muted text-xs font-semibold text-muted-foreground">
              {initials}
            </span>
          )}
          <p className="truncate text-sm font-bold tracking-wide text-foreground uppercase">
            {brand}
          </p>
        </div>

        <div className="min-w-0 space-y-0.5 text-center text-xs leading-relaxed text-foreground">
          <p className="font-medium">{displayName}</p>
          {addressLine ? <p>{addressLine}</p> : null}
          {cityState ? <p>{cityState}</p> : null}
          {countryZip ? <p>{countryZip}</p> : null}
          {!addressLine && !cityState && !countryZip ? (
            <p className="text-muted-foreground">Add an address</p>
          ) : null}
        </div>

        <div className="min-w-0 space-y-0.5 text-left text-xs leading-relaxed text-foreground sm:text-right">
          {website ? <p className="truncate">{website}</p> : null}
          {phone ? <p>{phone}</p> : null}
          {!website && !phone ? (
            <p className="text-muted-foreground">Add contact details</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
