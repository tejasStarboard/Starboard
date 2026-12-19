export class QuoteNotFoundError extends Error {
  constructor() {
    super("quote_not_found")
    this.name = "QuoteNotFoundError"
  }
}

export class QuoteNotEditableError extends Error {
  constructor(readonly status: string) {
    super("quote_not_editable")
    this.name = "QuoteNotEditableError"
  }
}

export class QuoteInvalidTransitionError extends Error {
  constructor(
    readonly from: string,
    readonly to: string
  ) {
    super("quote_invalid_transition")
    this.name = "QuoteInvalidTransitionError"
  }
}
