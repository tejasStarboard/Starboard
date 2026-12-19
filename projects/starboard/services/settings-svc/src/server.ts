import { ConfigModule } from "@workspace/config"
import { createDrizzleDb } from "@workspace/db"
import { StorageModule } from "@workspace/storage"
import { VaultModule, type VaultModuleConfig } from "@workspace/vault"
import postgres from "postgres"

import { createSettingsSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5301)
const env = new ConfigModule().create()

if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for settings-svc profile storage")
}

const {
  S3_BUCKET,
  S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY,
  S3_ENDPOINT,
  S3_REGION,
} = env

if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
  throw new Error(
    "S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY are required for avatar uploads"
  )
}

function createVaultConfig(): VaultModuleConfig {
  if (env.VAULT_PROVIDER !== "hashicorp") {
    return { provider: "memory" }
  }
  if (!env.VAULT_ADDR || !env.VAULT_TOKEN) {
    throw new Error(
      "VAULT_PROVIDER=hashicorp requires VAULT_ADDR and VAULT_TOKEN"
    )
  }
  return {
    provider: "hashicorp",
    address: env.VAULT_ADDR,
    token: env.VAULT_TOKEN,
    mount: env.VAULT_MOUNT,
  }
}

const sql = postgres(env.DATABASE_URL)
const db = createDrizzleDb(sql)
const storage = new StorageModule({
  provider: "s3",
  endpoint: S3_ENDPOINT,
  region: S3_REGION,
  bucket: S3_BUCKET,
  accessKeyId: S3_ACCESS_KEY_ID,
  secretAccessKey: S3_SECRET_ACCESS_KEY,
}).create()
const vault = new VaultModule(createVaultConfig()).create()

const app = createSettingsSvcApp({ db, storage, vault })

export default {
  port,
  fetch: app.fetch,
}

console.info(`[settings-svc] listening on http://localhost:${port}`)
console.info(`[settings-svc] storage s3 endpoint ${S3_ENDPOINT ?? "default"}`)
console.info(`[settings-svc] vault provider ${env.VAULT_PROVIDER}`)
