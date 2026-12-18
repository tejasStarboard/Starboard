#!/usr/bin/env node
/**
 * Greenfield regenerate of named Drizzle migration phases by domain.
 * Run from modules/db: node scripts/regenerate-phases.mjs
 *
 * Each phase expands the `schema` glob cumulatively so drizzle-kit emits
 * one SQL file per domain (auth → carriers → … → quotes → email_sync).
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

const seedSql = `INSERT INTO "carriers"."carriers" ("slug", "name", "type", "sort_order") VALUES
	('msc', 'MSC', 'FCL', 1),
	('maersk', 'Maersk', 'FCL', 2),
	('cma-cgm', 'CMA CGM', 'FCL', 3),
	('hapag-lloyd', 'Hapag-Lloyd', 'FCL', 4),
	('one', 'ONE', 'FCL', 5),
	('oocl', 'OOCL', 'FCL', 6),
	('hls', 'HLS — Contract API (CargoLane)', 'FCL', 7),
	('ecu-worldwide', 'ECU Worldwide', 'LCL', 8),
	('vanguard-logistics', 'Vanguard Logistics', 'LCL', 9),
	('odyssey', 'Odyssey', 'LCL', 10)
ON CONFLICT ("slug") DO NOTHING;
`

const phases = [
  { name: "auth", files: ["./src/schema/auth.ts"] },
  {
    name: "carriers",
    files: ["./src/schema/auth.ts", "./src/schema/carriers.ts"],
  },
  { name: "carriers_seed", custom: true },
  {
    name: "platform_domains",
    files: [
      "./src/schema/auth.ts",
      "./src/schema/carriers.ts",
      "./src/schema/api.ts",
      "./src/schema/usage.ts",
      "./src/schema/billing.ts",
      "./src/schema/webhooks.ts",
      "./src/schema/flags.ts",
    ],
  },
  {
    name: "notifications",
    files: [
      "./src/schema/auth.ts",
      "./src/schema/carriers.ts",
      "./src/schema/api.ts",
      "./src/schema/usage.ts",
      "./src/schema/billing.ts",
      "./src/schema/webhooks.ts",
      "./src/schema/flags.ts",
      "./src/schema/notifications.ts",
    ],
  },
  {
    name: "admin",
    files: [
      "./src/schema/auth.ts",
      "./src/schema/carriers.ts",
      "./src/schema/api.ts",
      "./src/schema/usage.ts",
      "./src/schema/billing.ts",
      "./src/schema/webhooks.ts",
      "./src/schema/flags.ts",
      "./src/schema/notifications.ts",
      "./src/schema/admin.ts",
    ],
  },
  {
    name: "quotes",
    files: [
      "./src/schema/auth.ts",
      "./src/schema/carriers.ts",
      "./src/schema/api.ts",
      "./src/schema/usage.ts",
      "./src/schema/billing.ts",
      "./src/schema/webhooks.ts",
      "./src/schema/flags.ts",
      "./src/schema/notifications.ts",
      "./src/schema/admin.ts",
      "./src/schema/quotes.ts",
    ],
  },
  {
    name: "email_sync",
    files: [
      "./src/schema/auth.ts",
      "./src/schema/carriers.ts",
      "./src/schema/api.ts",
      "./src/schema/usage.ts",
      "./src/schema/billing.ts",
      "./src/schema/webhooks.ts",
      "./src/schema/flags.ts",
      "./src/schema/notifications.ts",
      "./src/schema/admin.ts",
      "./src/schema/quotes.ts",
      "./src/schema/email-sync.ts",
    ],
  },
]

const originalConfig = readFileSync(configPath, "utf8")

function setSchemaFiles(files) {
  const body = files.map((f) => `    "${f}",`).join("\n")
  const next = originalConfig.replace(
    /schema:\s*(?:".*?"|\[[\s\S]*?\]),/,
    `schema: [\n${body}\n  ],`
  )
  if (next === originalConfig) {
    throw new Error("failed to patch schema in drizzle.config.ts")
  }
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
    if (phase.custom) {
      run(`pnpm exec drizzle-kit generate --custom --name ${phase.name}`)
      const file = sqlFiles().find((f) => !before.has(f))
      if (!file) throw new Error(`custom phase ${phase.name} produced no SQL`)
      writeFileSync(join(drizzleDir, file), seedSql)
      console.info(`wrote seed into ${file}`)
      continue
    }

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
