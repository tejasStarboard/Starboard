import {
  QuoteInvalidTransitionError,
  QuoteNotEditableError,
  QuoteNotFoundError,
} from "../dao/quote.errors"

export class QuoteServiceError extends Error {
  constructor(
    readonly code: "not_found" | "not_editable" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "QuoteServiceError"
  }
}

export function rethrowDao(err: unknown): never {
  if (err instanceof QuoteNotFoundError) {
    throw new QuoteServiceError("not_found", "Quote not found")
  }
  if (err instanceof QuoteNotEditableError) {
    throw new QuoteServiceError(
      "not_editable",
      `Quote status ${err.status} is not editable`
    )
  }
  if (err instanceof QuoteInvalidTransitionError) {
    throw new QuoteServiceError(
      "invalid",
      `Cannot move quote from ${err.from} to ${err.to}`
    )
  }
  throw err
}
