import type { NotificationsPort, NotifyInput, NotifyResult } from "../port"

/**
 * Route by channel: in_app → drizzle/memory, email → email-capable adapter,
 * slack → Slack adapter.
 */
export class CompositeNotificationsAdapter implements NotificationsPort {
  constructor(
    private readonly routes: {
      inApp: NotificationsPort
      email: NotificationsPort
      slack: NotificationsPort
    }
  ) {}

  notify(input: NotifyInput): Promise<NotifyResult> {
    if (input.channel === "slack") return this.routes.slack.notify(input)
    if (input.channel === "email") return this.routes.email.notify(input)
    return this.routes.inApp.notify(input)
  }
}
