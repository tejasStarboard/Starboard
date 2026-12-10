import {
  FetchHttpClient,
  type AttributeMap,
  type HttpClient,
} from "@workspace/module-kit"

import type { AnalyticsPort } from "../port"

export type MixpanelAnalyticsOptions = {
  token: string
  http?: HttpClient
}

export class MixpanelAnalyticsAdapter implements AnalyticsPort {
  readonly #token: string
  readonly #http: HttpClient

  constructor(options: MixpanelAnalyticsOptions) {
    this.#token = options.token
    this.#http = options.http ?? new FetchHttpClient()
  }

  async track(
    event: string,
    properties: AttributeMap = {},
    distinctId?: string
  ): Promise<void> {
    const payload = [
      {
        event,
        properties: {
          token: this.#token,
          distinct_id: distinctId,
          ...properties,
        },
      },
    ]
    await this.#http.fetch("https://api.mixpanel.com/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
  }

  async identify(distinctId: string, traits: AttributeMap = {}): Promise<void> {
    await this.#http.fetch("https://api.mixpanel.com/engage#profile-set", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([
        {
          $token: this.#token,
          $distinct_id: distinctId,
          $set: traits,
        },
      ]),
    })
  }
}
