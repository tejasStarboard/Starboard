import { SearchCombobox } from "@/components/browse/search-combobox"
import { CONTRACT_CURRENCIES } from "@/lib/currencies"

export function ContractCurrencySelect({
  value,
  fallback,
  onValueChange,
  "aria-label": ariaLabel,
}: {
  value: string
  fallback: string
  onValueChange: (currency: string) => void
  "aria-label": string
}) {
  const currency = value.trim() || fallback.trim() || "USD"
  const options = currencyOptions(currency)

  return (
    <SearchCombobox
      value={currency}
      options={options}
      onValueChange={(next) => onValueChange(next.trim() || currency)}
      placeholder="Search currency"
      emptyLabel="No matching currency."
      allowCustom
      aria-label={ariaLabel}
    />
  )
}

function currencyOptions(current: string) {
  const codes = CONTRACT_CURRENCIES.some(
    (code) => code.toLowerCase() === current.toLowerCase()
  )
    ? [...CONTRACT_CURRENCIES]
    : [current, ...CONTRACT_CURRENCIES]
  return codes.map((code) => ({ value: code, label: code }))
}
