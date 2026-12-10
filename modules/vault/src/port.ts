import { InjectionToken } from "@workspace/module-kit"

export interface VaultPort {
  getSecret(path: string): Promise<string | null>
  setSecret(path: string, value: string): Promise<void>
  deleteSecret(path: string): Promise<void>
  listSecrets(prefix?: string): Promise<string[]>
}

export const VaultToken = new InjectionToken<VaultPort>("VaultPort")
