import { readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { pathToFileURL } from "node:url"

import {
  assertUniqueAuditEvents,
  clearRegisteredAuditEvents,
  defineAuditedEvent,
  listRegisteredAuditEvents,
  registerAuditEvent,
  type RegisteredAuditEvent,
} from "@workspace/audit"
import { describe, expect, test } from "vite-plus/test"

const root = join(import.meta.dirname, "../..")

function walkAuditEventFiles(dir: string, out: string[] = []): string[] {
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }

  for (const name of entries) {
    if (name === "node_modules" || name === "dist" || name === ".turbo") {
      continue
    }
    const full = join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      walkAuditEventFiles(full, out)
      continue
    }
    if (name === "audit-events.ts") {
      out.push(full)
    }
  }
  return out
}

clearRegisteredAuditEvents()

const auditEventFiles = [
  ...walkAuditEventFiles(join(root, "modules")),
  ...walkAuditEventFiles(join(root, "internals")),
].sort()

for (const file of auditEventFiles) {
  const source = relative(root, file)
  const before = listRegisteredAuditEvents().length
  await import(pathToFileURL(file).href)
  for (const event of listRegisteredAuditEvents().slice(before)) {
    if (!event.source) {
      event.source = source
    }
  }
}

const registeredEvents: RegisteredAuditEvent[] =
  listRegisteredAuditEvents().map((event) => ({ ...event }))

describe("audit events uniqueness", () => {
  test("discovers at least one audit-events.ts under modules/ and internals/", () => {
    expect(auditEventFiles.length).toBeGreaterThan(0)
    expect(registeredEvents.length).toBeGreaterThan(0)
  })

  test("every action+resource pair is unique across the monorepo", () => {
    expect(() => assertUniqueAuditEvents(registeredEvents)).not.toThrow()

    const keys = registeredEvents.map(
      (event) => `${event.action}::${event.resource ?? ""}`
    )
    expect(new Set(keys).size).toBe(keys.length)
  })

  test("registerAuditEvent rejects a duplicate action+resource", () => {
    clearRegisteredAuditEvents()
    registerAuditEvent({
      action: "test.dup",
      resource: "test",
      source: "first",
    })
    expect(() =>
      registerAuditEvent({
        action: "test.dup",
        resource: "test",
        source: "second",
      })
    ).toThrow(/Duplicate audit event/)
  })

  test("defineAuditedEvent rejects a duplicate action+resource", () => {
    clearRegisteredAuditEvents()
    defineAuditedEvent({
      action: "test.define.dup",
      resource: "test",
      source: "first",
    })
    expect(() =>
      defineAuditedEvent({
        action: "test.define.dup",
        resource: "test",
        source: "second",
      })
    ).toThrow(/Duplicate audit event/)
  })
})
