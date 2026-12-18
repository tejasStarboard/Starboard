import type { Db } from "@workspace/db"
import type { EmailPort } from "@workspace/email"
import type { Container, ModuleProvider } from "@workspace/module-kit"

import { CompositeNotificationsAdapter } from "./adapters/composite"
import { DrizzleNotificationsAdapter } from "./adapters/drizzle"
import { MemoryNotificationsAdapter } from "./adapters/memory"
import {
  SlackNotificationsAdapter,
  type SlackNotificationsOptions,
} from "./adapters/slack"
import { NotificationsToken, type NotificationsPort } from "./port"

export type NotificationsModuleConfig =
  | { provider: "memory"; email?: EmailPort }
  | { provider: "drizzle"; db: Db; email?: EmailPort }
  | ({ provider: "slack" } & SlackNotificationsOptions)
  | {
      provider: "composite"
      db?: Db
      email?: EmailPort
      slack: SlackNotificationsOptions
    }

export class NotificationsModule implements ModuleProvider {
  constructor(private readonly config: NotificationsModuleConfig) {}

  create(): NotificationsPort {
    if (this.config.provider === "drizzle") {
      return new DrizzleNotificationsAdapter(this.config.db, this.config.email)
    }
    if (this.config.provider === "slack") {
      return new SlackNotificationsAdapter(this.config)
    }
    if (this.config.provider === "composite") {
      const inApp = this.config.db
        ? new DrizzleNotificationsAdapter(this.config.db, this.config.email)
        : new MemoryNotificationsAdapter(this.config.email)
      const email = inApp
      const slack = new SlackNotificationsAdapter(this.config.slack)
      return new CompositeNotificationsAdapter({ inApp, email, slack })
    }
    return new MemoryNotificationsAdapter(this.config.email)
  }

  register(container: Container): void {
    container.bind(NotificationsToken, this.create())
  }
}
