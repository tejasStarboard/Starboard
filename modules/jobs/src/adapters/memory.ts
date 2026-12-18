import type { JsonObject } from "@workspace/module-kit"

import type { EnqueueOptions, JobHandle, JobStatus, JobsPort } from "../port"

type Entry = {
  name: string
  payload?: JsonObject
  status: JobStatus
  queue?: string
}

/** In-process job store for local stubs and tests. Does not run workflows. */
export class MemoryJobsAdapter implements JobsPort {
  readonly #jobs = new Map<string, Entry>()
  #seq = 0

  async enqueue(
    name: string,
    payload?: JsonObject,
    opts?: EnqueueOptions
  ): Promise<JobHandle> {
    const id = `mem_${++this.#seq}`
    this.#jobs.set(id, {
      name,
      payload,
      status: "queued",
      queue: opts?.queue,
    })
    return { id, name, status: "queued" }
  }

  async getStatus(id: string): Promise<JobHandle | null> {
    const hit = this.#jobs.get(id)
    if (!hit) return null
    return { id, name: hit.name, status: hit.status }
  }
}
