export class AppError extends Error {
  readonly status: number
  readonly code: string
  readonly publicMessage: string

  constructor(input: {
    status: number
    code: string
    publicMessage: string
    cause?: unknown
  }) {
    super(input.publicMessage)
    this.name = "AppError"
    this.status = input.status
    this.code = input.code
    this.publicMessage = input.publicMessage
    if (input.cause !== undefined) {
      ;(this as Error & { cause?: unknown }).cause = input.cause
    }
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError
}
