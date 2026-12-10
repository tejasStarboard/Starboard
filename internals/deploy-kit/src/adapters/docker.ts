import type { DeployContext, DeployPlan } from "../port"
import { BaseDeployAdapter } from "./base"

export class DockerDeployAdapter extends BaseDeployAdapter {
  readonly name = "docker"

  plan(ctx: DeployContext): DeployPlan {
    return {
      adapter: this.name,
      targets: [
        {
          kind: "container",
          name: "stack",
          dockerfile: `${ctx.rootDir}/infra/compose/Dockerfile`,
          context: ctx.rootDir,
        },
      ],
      notes: ["Stub adapter — implement compose/k8s apply later"],
    }
  }
}
