import { InjectionToken } from "@workspace/module-kit"

export type DeployTarget =
  | { kind: "pages"; name: string; dir: string }
  | { kind: "container"; name: string; dockerfile: string; context: string }

export type DeployPlan = {
  adapter: string
  targets: DeployTarget[]
  notes?: string[]
}

export type DeployContext = {
  rootDir: string
  env: Record<string, string | undefined>
}

export interface DeployAdapter {
  readonly name: string
  plan(ctx: DeployContext): DeployPlan
  apply?(plan: DeployPlan): Promise<void>
}

export const DeployAdapterToken = new InjectionToken<DeployAdapter>(
  "DeployAdapter"
)
