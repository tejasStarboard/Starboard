import { Hono } from "hono"
import { z } from "zod"

import type { AiManager } from "../managers/ai.manager"
import type { GatewayHonoEnv } from "../types"

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string(),
      })
    )
    .min(1),
})

export class AiController {
  constructor(private readonly manager: AiManager) {}

  routes(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()

    app.post("/chat", async (c) => {
      const body = chatSchema.parse(await c.req.json())
      const result = await this.manager.chat(body.messages)

      if (result.kind === "stub") {
        return c.json({ text: result.text, stub: result.stub }, 200)
      }

      return c.json({ error: result.error, hint: result.hint }, 501)
    })

    return app
  }
}
