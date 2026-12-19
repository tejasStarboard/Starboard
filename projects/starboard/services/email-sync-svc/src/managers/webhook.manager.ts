import type {
  GraphNotificationItem,
  WebhookService,
} from "../services/webhook.service"

export class WebhookManager {
  constructor(private readonly service: WebhookService) {}

  handleNotifications(input: {
    provider: string
    emailAddress: string
    items: GraphNotificationItem[]
  }) {
    return this.service.handleNotifications(input)
  }
}
