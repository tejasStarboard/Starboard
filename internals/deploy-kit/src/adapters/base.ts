import type { DeployAdapter, DeployContext, DeployPlan } from "../port"

/** Shared apply stub — subclasses only override planning (OCP). */
export abstract class BaseDeployAdapter implements DeployAdapter {
  abstract readonly name: string
  abstract plan(ctx: DeployContext): DeployPlan

  async apply(plan: DeployPlan): Promise<void> {
    console.info(
      `[deploy:${plan.adapter}] plan ready`,
      plan.targets.length,
      "targets"
    )
  }
}
