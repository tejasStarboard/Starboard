import type { Container, ModuleProvider } from "@workspace/module-kit"

import { DbOsJobsAdapter, type DbOsJobsOptions } from "./adapters/dbos"
import { MemoryJobsAdapter } from "./adapters/memory"
import { JobsToken, type JobsPort } from "./port"

export type JobsModuleConfig =
  | { provider: "memory" }
  | ({ provider: "dbos" } & DbOsJobsOptions)

export class JobsModule implements ModuleProvider {
  constructor(private readonly config: JobsModuleConfig) {}

  create(): JobsPort {
    if (this.config.provider === "dbos") {
      return DbOsJobsAdapter.fromOptions(this.config)
    }
    return new MemoryJobsAdapter()
  }

  register(container: Container): void {
    container.bind(JobsToken, this.create())
  }
}
