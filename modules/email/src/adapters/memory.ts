import type { EmailPort, SendEmailInput, SendEmailResult } from "../port"

/** Local stub — records sends in memory and returns fake message ids. */
export class MemoryEmailAdapter implements EmailPort {
  readonly sent: SendEmailInput[] = []
  #seq = 0

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    this.sent.push(input)
    return { id: `msg_mem_${++this.#seq}` }
  }
}
