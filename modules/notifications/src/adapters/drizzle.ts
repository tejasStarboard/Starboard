import { notifications, type Db } from "@workspace/db"
import type { EmailPort } from "@workspace/email"

import type { NotificationsPort, NotifyInput, NotifyResult } from "../port"

export class DrizzleNotificationsAdapter implements NotificationsPort {
  constructor(
    private readonly db: Db,
    private readonly email?: EmailPort
  ) {}

  async notify(input: NotifyInput): Promise<NotifyResult> {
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

    if (input.channel === "slack") {
      throw new Error(
        "slack channel requires SlackNotificationsAdapter or CompositeNotificationsAdapter"
      )
    }

    const [row] = await this.db
      .insert(notifications)
      .values({
        userId: input.userId,
        channel: input.channel,
        template: input.template,
        subject: input.subject,
        payload: input.payload,
        status: input.channel === "email" ? "sent" : "unread",
      })
      .returning({ id: notifications.id })

    if (!row) throw new Error("notification_insert_failed")
    return { id: row.id }
  }
}
