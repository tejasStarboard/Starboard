export type FxErrorCode =
  | "unsupported_currency"
  | "invalid_amount"
  | "unavailable"

export class FxError extends Error {
  readonly code: FxErrorCode

  constructor(code: FxErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = "FxError"
    this.code = code
  }
}
