import { createHmac } from "node:crypto"

import type {
  DeliverWebhookInput,
  DeliverWebhookResult,
  WebhooksPort,
} from "../port"

export type HttpWebhooksOptions = {
  http?: typeof fetch
  maxAttempts?: number
}

function sign(secret: string, body: string): string {
  return createHmac("sha256", secret).update(body).digest("hex")
}

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms))
}

/** HMAC-SHA256 signed outbound delivery with bounded retries. */
export class HttpWebhooksAdapter implements WebhooksPort {
  #seq = 0

  constructor(private readonly options: HttpWebhooksOptions = {}) {}

  async deliver(input: DeliverWebhookInput): Promise<DeliverWebhookResult> {
    const http = this.options.http ?? fetch
    const maxAttempts = this.options.maxAttempts ?? 3
    const id = `wh_http_${++this.#seq}`
    const body = JSON.stringify({
      id,
      event: input.event,
      payload: input.payload,
    })
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "x-webhook-id": id,
      "x-webhook-event": input.event,
    }
    if (input.secret) {
      headers["x-webhook-signature"] = sign(input.secret, body)
    }

    let lastError: string | undefined
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await http(input.url, {
          method: "POST",
          headers,
          body,
        })
        if (res.ok) {
          return { id, status: "delivered", attempts: attempt }
        }
        lastError = `HTTP ${res.status}`
      } catch (err) {
        lastError = err instanceof Error ? err.message : "request_failed"
      }
      if (attempt < maxAttempts) {
        await sleep(100 * 2 ** (attempt - 1))
      }
    }
    return {
      id,
      status: "failed",
      attempts: maxAttempts,
      lastError,
    }
  }
}
