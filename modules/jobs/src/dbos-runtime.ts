import { DBOS } from "@dbos-inc/dbos-sdk"
import type { JsonObject } from "@workspace/module-kit"

export type TemplateJobInput = {
  name: string
  payload: JsonObject
}

/**
 * Default template workflow — products register additional workflows before launch.
 * Must match `DbOsJobsAdapter` workflowName (`template.job`).
 */
async function templateJobWorkflow(input: TemplateJobInput): Promise<{
  ok: true
  name: string
}> {
  await DBOS.runStep(async () => {
    DBOS.logger.info(`template.job ran: ${input.name}`)
  })
  return { ok: true, name: input.name }
}

export type LaunchDbOsRuntimeOptions = {
  databaseUrl: string
  appName?: string
  queueName?: string
}

/**
 * Launch the DBOS executor in a worker process and register the default queue + workflow.
 * Call after product `registerWorkflows()` so custom workflows are registered first.
 */
export async function launchDbOsRuntime(
  options: LaunchDbOsRuntimeOptions
): Promise<void> {
  DBOS.setConfig({
    name: options.appName ?? "starboard",
    systemDatabaseUrl: options.databaseUrl,
  })

  DBOS.registerWorkflow(templateJobWorkflow, { name: "template.job" })

  await DBOS.launch()
  await DBOS.registerQueue(options.queueName ?? "default")
}
