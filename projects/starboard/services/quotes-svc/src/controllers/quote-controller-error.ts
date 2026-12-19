import { QuoteServiceError } from "../services/quote.service"

export function serviceErrorPayload(err: QuoteServiceError): {
  status: 400 | 404 | 409
  body: { error: string; message: string }
} {
  if (err.code === "not_found") {
    return {
      status: 404,
      body: { error: "not_found", message: err.message },
    }
  }
  if (err.code === "not_editable") {
    return {
      status: 409,
      body: { error: "not_editable", message: err.message },
    }
  }
  return {
    status: 400,
    body: { error: "invalid", message: err.message },
  }
}

export function handleServiceError(err: unknown) {
  if (err instanceof QuoteServiceError) {
    return serviceErrorPayload(err)
  }
  throw err
}
