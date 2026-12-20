import { isPackDetails, type PackDetails } from "@workspace/quotes-kernel"

export function asPackDetails(value: unknown): PackDetails {
  return isPackDetails(value) ? value : {}
}
