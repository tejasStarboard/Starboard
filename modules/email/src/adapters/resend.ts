import type { EmailPort, SendEmailInput, SendEmailResult } from "../port"

export type ResendEmailOptions = {
  apiKey: string
  from: string
  http?: typeof fetch
}

/** Resend HTTP API — https://resend.com/docs/api-reference/emails/send-email */
export class ResendEmailAdapter implements EmailPort {
  constructor(private readonly options: ResendEmailOptions) {}

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    const http = this.options.http ?? fetch
    const to = Array.isArray(input.to) ? input.to : [input.to]
    const res = await http("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.options.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: input.from ?? this.options.from,
        to,
        subject: input.subject,
        text: input.text,
        html: input.html,
      }),
    })
    if (!res.ok) {
      const body = await res.text()
      throw new Error(`Resend send failed (${res.status}): ${body}`)
    }
    const data = (await res.json()) as { id?: string }
    if (!data.id) {
      throw new Error("Resend send failed: missing id in response")
    }
    return { id: data.id }
  }
}
