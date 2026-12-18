import { InjectionToken, type JsonObject } from "@workspace/module-kit"

export type NotificationChannel = "in_app" | "email" | "slack"

export type NotifyInput = {
  userId: string
  channel: NotificationChannel
  template: string
  payload?: JsonObject
  /** Required when channel is email (product owns addressing). */
  email?: string
  subject?: string
  /** Slack channel id/name; falls back to SLACK_DEFAULT_CHANNEL. */
  slackChannel?: string
}

export type NotifyResult = {
  id: string
}

export interface NotificationsPort {
  notify(input: NotifyInput): Promise<NotifyResult>
}

export const NotificationsToken = new InjectionToken<NotificationsPort>(
  "NotificationsPort"
)
