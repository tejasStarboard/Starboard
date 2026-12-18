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
      notes: ["Docker apply is not implemented — use compose/k8s manually"],
    }
  }

  override async apply(_plan: DeployPlan): Promise<void> {
    throw new Error(
      "not_implemented: docker DeployPort.apply — see deploy/adapters/docker/README.md"
    )
  }
}
