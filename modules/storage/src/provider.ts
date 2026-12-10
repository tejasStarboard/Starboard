import type { Container, ModuleProvider } from "@workspace/module-kit"

import { S3StorageAdapter } from "./adapters/s3"
import { StorageToken, type S3StorageOptions, type StoragePort } from "./port"

export type StorageModuleConfig = { provider: "s3" } & S3StorageOptions

export class StorageModule implements ModuleProvider {
  constructor(private readonly config: StorageModuleConfig) {}

  create(): StoragePort {
    return S3StorageAdapter.fromOptions(this.config)
  }

  register(container: Container): void {
    container.bind(StorageToken, this.create())
  }
}
