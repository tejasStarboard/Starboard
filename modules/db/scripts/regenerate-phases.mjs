#!/usr/bin/env node
/**
 * Greenfield regenerate of named Drizzle migration phases by domain.
 * Run from modules/db: node scripts/regenerate-phases.mjs
 *
 * Platform/template schemas first, then product schemas.
 * Each phase expands the schema file list cumulatively so drizzle-kit emits
 * one SQL file per domain.
 */
import { execSync } from "node:child_process"
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const configPath = join(root, "drizzle.config.ts")
const drizzleDir = join(root, "drizzle")

const auth = ["./src/schema/auth.ts"]
const audit = [...auth, "./src/schema/audit.ts"]
const api = [...audit, "./src/schema/api.ts"]
const usage = [...api, "./src/schema/usage.ts"]
const billing = [...usage, "./src/schema/billing.ts"]
const webhooks = [...billing, "./src/schema/webhooks.ts"]
const flags = [...webhooks, "./src/schema/flags.ts"]
const notifications = [...flags, "./src/schema/notifications.ts"]
const admin = [...notifications, "./src/schema/admin.ts"]
const emailSync = [...admin, "./src/schema/email-sync.ts"]
const credentials = [...emailSync, "./src/schema/credentials.ts"]
const packs = [
  ...credentials,
  "./src/schema/quotes-details.ts",
  "./src/schema/packs-schema.ts",
  "./src/schema/packs.ts",
]
const quotes = [
  ...packs,
  "./src/schema/quotes-schema.ts",
  "./src/schema/quotes.ts",
]
const geodata = [...quotes, "./src/schema/geodata.ts"]
const documents = [...geodata, "./src/schema/documents.ts"]
const bookings = [
  ...documents,
  "./src/schema/bookings-schema.ts",
  "./src/schema/bookings.ts",
]

const phases = [
  { name: "auth", files: auth },
  { name: "audit", files: audit },
  { name: "api", files: api },
  { name: "usage", files: usage },
  { name: "billing", files: billing },
  { name: "webhooks", files: webhooks },
  { name: "flags", files: flags },
  { name: "notifications", files: notifications },
  { name: "admin", files: admin },
  { name: "email_sync", files: emailSync },
  { name: "credentials", files: credentials },
  { name: "packs", files: packs },
  { name: "quotes", files: quotes },
  { name: "geodata", files: geodata },
  { name: "documents", files: documents },
  { name: "bookings", files: bookings },
]

const originalConfig = readFileSync(configPath, "utf8")

function setSchemaFiles(files) {
  const body = files.map((f) => `    "${f}",`).join("\n")
  const schemaBlock = /schema:\s*(?:".*?"|\[[\s\S]*?\]),/
  if (!schemaBlock.test(originalConfig)) {
    throw new Error("failed to patch schema in drizzle.config.ts")
  }
  const next = originalConfig.replace(schemaBlock, `schema: [\n${body}\n  ],`)
  writeFileSync(configPath, next)
}

function restoreConfig() {
  writeFileSync(configPath, originalConfig)
}

function run(cmd) {
  console.info(`$ ${cmd}`)
  execSync(cmd, { cwd: root, stdio: "inherit", env: process.env })
}

function sqlFiles() {
  return readdirSync(drizzleDir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
}

rmSync(drizzleDir, { recursive: true, force: true })
mkdirSync(join(drizzleDir, "meta"), { recursive: true })
writeFileSync(
  join(drizzleDir, "meta", "_journal.json"),
  JSON.stringify(
    { version: "7", dialect: "postgresql", entries: [] },
    null,
    2
  ) + "\n"
)

try {
  for (const phase of phases) {
    const before = new Set(sqlFiles())
    setSchemaFiles(phase.files)
    run(`pnpm exec drizzle-kit generate --name ${phase.name}`)
    const created = sqlFiles().find((f) => !before.has(f))
    if (!created) {
      throw new Error(`phase ${phase.name} produced no SQL (no schema diff?)`)
    }
    console.info(`created ${created}`)
  }

  const quotesFile = sqlFiles()
    .filter((f) => /quotes/.test(f) && !/email/.test(f))
    .at(-1)
  if (quotesFile) {
    const path = join(drizzleDir, quotesFile)
    let sql = readFileSync(path, "utf8")
    if (!sql.includes("quotes_short_id_format_chk")) {
      sql +=
        `--> statement-breakpoint\n` +
        `ALTER TABLE "quotes"."quotes" ADD CONSTRAINT "quotes_short_id_format_chk" ` +
        `CHECK ("short_id" ~ '^[A-Z0-9]{6}$');\n`
      writeFileSync(path, sql)
      console.info(`appended short_id CHECK to ${quotesFile}`)
    }
  }
} finally {
  restoreConfig()
}

console.info("\nRegenerated phases:")
for (const f of sqlFiles()) console.info(`  ${f}`)
