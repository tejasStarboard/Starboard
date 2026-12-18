import { InjectionToken, type JsonObject } from "@workspace/module-kit"

export type JobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "unknown"

export type JobHandle = {
  id: string
  name: string
  status: JobStatus
}

export type EnqueueOptions = {
  /** Deduplication / idempotency key when the adapter supports it. */
  dedupeKey?: string
  /** Queue name when the adapter partitions work across queues. */
  queue?: string
}

export interface JobsPort {
  enqueue(
    name: string,
    payload?: JsonObject,
    opts?: EnqueueOptions
  ): Promise<JobHandle>
  getStatus(id: string): Promise<JobHandle | null>
}

export const JobsToken = new InjectionToken<JobsPort>("JobsPort")
