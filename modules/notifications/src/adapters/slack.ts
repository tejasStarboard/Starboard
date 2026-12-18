import type { NotificationsPort, NotifyInput, NotifyResult } from "../port"

export type SlackNotificationsOptions = {
  botToken: string
  defaultChannel?: string
  http?: typeof fetch
}

/** Posts chat messages via Slack Web API (`chat.postMessage`). */
export class SlackNotificationsAdapter implements NotificationsPort {
  #seq = 0

  constructor(private readonly options: SlackNotificationsOptions) {}

  async notify(input: NotifyInput): Promise<NotifyResult> {
    if (input.channel !== "slack") {
      throw new Error("SlackNotificationsAdapter only supports channel=slack")
    }
    const channel =
      input.slackChannel ??
      (typeof input.payload?.["channel"] === "string"
        ? input.payload["channel"]
        : undefined) ??
      this.options.defaultChannel
    if (!channel) {
      throw new Error(
        "slack channel requires slackChannel or SLACK_DEFAULT_CHANNEL"
      )
    }
    const text =
      typeof input.payload?.["text"] === "string"
        ? input.payload["text"]
        : (input.subject ?? `Notification: ${input.template}`)

    const http = this.options.http ?? fetch
    const res = await http("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.options.botToken}`,
        "content-type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({ channel, text }),
    })
    const body = (await res.json()) as {
      ok?: boolean
      error?: string
      ts?: string
    }
    if (!body.ok) {
      throw new Error(`slack_post_failed: ${body.error ?? res.status}`)
    }
    return { id: body.ts ?? `ntf_slack_${++this.#seq}` }
  }
}
