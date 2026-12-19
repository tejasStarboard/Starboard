import { DBOSClient, type WorkflowStatus } from "@dbos-inc/dbos-sdk"
import type { JsonObject } from "@workspace/module-kit"

import type { EnqueueOptions, JobHandle, JobStatus, JobsPort } from "../port"

export type DbOsJobsOptions = {
  /** DBOS system database URL (Postgres). Defaults to DATABASE_URL. */
  databaseUrl?: string
  /** Application name passed to DBOS. */
  appName?: string
  /** Queue name for enqueued workflows. */
  queueName?: string
  /**
   * Workflow method name registered on the worker.
   * Default: `template.job` (see projects/starboard/workers/browser).
   */
  workflowName?: string
}

function mapStatus(status: string | undefined): JobStatus {
  switch (status) {
    case "ENQUEUED":
    case "DELAYED":
      return "queued"
    case "PENDING":
    case "SUSPENDED":
      return "running"
    case "SUCCESS":
      return "succeeded"
    case "ERROR":
    case "MAX_RECOVERY_ATTEMPTS_EXCEEDED":
      return "failed"
    case "CANCELLED":
      return "cancelled"
    default:
      return "unknown"
  }
}

/**
 * Enqueue / status via DBOSClient (no executor in this process).
 * Workers call `DBOS.launch()` and register workflows that dequeue jobs.
 */
export class DbOsJobsAdapter implements JobsPort {
  readonly #databaseUrl: string
  readonly #appName: string
  readonly #queueName: string
  readonly #workflowName: string
  #client: DBOSClient | null = null

  constructor(private readonly options: DbOsJobsOptions = {}) {
    const databaseUrl =
      options.databaseUrl ?? process.env.DATABASE_URL ?? undefined
    if (!databaseUrl) {
      throw new Error(
        "DbOsJobsAdapter requires databaseUrl or DATABASE_URL for JOBS_PROVIDER=dbos"
      )
    }
    this.#databaseUrl = databaseUrl
    this.#appName = options.appName ?? "starboard"
    this.#queueName = options.queueName ?? "default"
    this.#workflowName = options.workflowName ?? "template.job"
  }

  static fromOptions(options: DbOsJobsOptions): DbOsJobsAdapter {
    return new DbOsJobsAdapter(options)
  }

  async #getClient(): Promise<DBOSClient> {
    if (this.#client) return this.#client
    this.#client = await DBOSClient.create({
      systemDatabaseUrl: this.#databaseUrl,
      applicationName: this.#appName,
    })
    return this.#client
  }

  async enqueue(
    name: string,
    payload?: JsonObject,
    opts?: EnqueueOptions
  ): Promise<JobHandle> {
    const client = await this.#getClient()
    const queueName = opts?.queue ?? this.#queueName
    const handle = await client.enqueue(
      {
        queueName,
        workflowName: this.#workflowName,
        applicationName: this.#appName,
        deduplicationID: opts?.dedupeKey,
        workflowID: opts?.dedupeKey,
        attributes: { jobName: name },
      },
      { name, payload: payload ?? {} }
    )
    const status = await handle.getStatus()
    return {
      id: handle.workflowID,
      name,
      status: mapStatus(status?.status),
    }
  }

  async getStatus(id: string): Promise<JobHandle | null> {
    const client = await this.#getClient()
    const status: WorkflowStatus | undefined = await client.getWorkflow(id)
    if (!status) return null
    const fromAttr = status.attributes?.["jobName"]
    const name =
      typeof fromAttr === "string"
        ? fromAttr
        : typeof status.workflowName === "string"
          ? status.workflowName
          : "unknown"
    return {
      id,
      name,
      status: mapStatus(status.status),
    }
  }

  async destroy(): Promise<void> {
    if (this.#client) {
      await this.#client.destroy()
      this.#client = null
    }
  }
}
