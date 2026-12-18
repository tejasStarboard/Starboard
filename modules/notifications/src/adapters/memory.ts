import type { EmailPort } from "@workspace/email"

import type { NotificationsPort, NotifyInput, NotifyResult } from "../port"

export type MemoryNotification = NotifyInput & { id: string; at: Date }

/**
 * In-app notifications stay in memory. Email channel fans out via EmailPort
 * when provided — products own template copy (subject/body from payload).
 */
export class MemoryNotificationsAdapter implements NotificationsPort {
  readonly inbox: MemoryNotification[] = []
  #seq = 0

  constructor(private readonly email?: EmailPort) {}

  async notify(input: NotifyInput): Promise<NotifyResult> {
    if (input.channel === "slack") {
      throw new Error(
        "slack channel requires SlackNotificationsAdapter or CompositeNotificationsAdapter"
      )
    }

    const id = `ntf_mem_${++this.#seq}`
    this.inbox.push({ ...input, id, at: new Date() })

    if (input.channel === "email") {
      if (!this.email) {
        throw new Error("email channel requires EmailPort")
      }
      if (!input.email) {
        throw new Error("email channel requires input.email")
      }
      const text =
        typeof input.payload?.["text"] === "string"
          ? input.payload["text"]
          : `Notification: ${input.template}`
      await this.email.send({
        to: input.email,
        subject: input.subject ?? input.template,
        text,
      })
    }

    return { id }
  }
}
