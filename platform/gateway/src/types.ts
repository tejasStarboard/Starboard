import type { Session } from "@workspace/auth"

export type GatewayVariables = {
  requestId: string
  publicTenantId?: string
  session?: Session
}

export type GatewayHonoEnv = {
  Variables: GatewayVariables
}
