import type { Container, ModuleProvider } from "@workspace/module-kit"

import { MemoryStorageAdapter } from "./adapters/memory"
import { S3StorageAdapter } from "./adapters/s3"
import { StorageToken, type S3StorageOptions, type StoragePort } from "./port"

export type StorageModuleConfig =
  | { provider: "memory" }
  | ({ provider: "s3" } & S3StorageOptions)

export class StorageModule implements ModuleProvider {
  constructor(private readonly config: StorageModuleConfig) {}

  create(): StoragePort {
    if (this.config.provider === "s3") {
      return S3StorageAdapter.fromOptions(this.config)
    }
    return new MemoryStorageAdapter()
  }

  register(container: Container): void {
    container.bind(StorageToken, this.create())
  }
}
