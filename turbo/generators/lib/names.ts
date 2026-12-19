import { existsSync } from "node:fs"
import { join } from "node:path"

import {
  productRoot,
  serviceRoot,
  workerRoot,
} from "./projects"

export const RESERVED = new Set([
  "shell",
  "web",
  "api",
  "gateway",
  "auth",
  "feature-flags",
  "platform",
  "modules",
  "internals",
  "product",
  "console",
  "control-panel",
  "remotes",
  "services",
  "workers",
  "worker",
  "projects",
  "domains",
])

export const REMOTE_SUFFIX = "-mfe"
export const SERVICE_SUFFIX = "-svc"

export function toEnvName(name: string) {
  return name.replace(/-/g, "_").toUpperCase()
}

export function titleCase(name: string) {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

export function pascalCase(name: string) {
  return titleCase(name).replace(/\s/g, "")
}

/** kebab-case → camelCase for JS identifiers (`rate-management-mfe` → `rateManagementMfe`). */
export function camelCase(name: string) {
  const pascal = pascalCase(name)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

export function stripSuffix(name: string, suffix: string) {
  return name.endsWith(suffix) ? name.slice(0, -suffix.length) : name
}

export function validateKebabName(
  value: string,
  root: string,
  kind: "remote" | "service" | "worker",
  project: string
) {
  if (!/^[a-z][a-z0-9-]*$/.test(value)) {
    return "Use kebab-case starting with a letter"
  }
  if (kind === "worker") {
    if (RESERVED.has(value)) {
      return "Reserved name"
    }
    if (existsSync(join(root, workerRoot(project), value))) {
      return `${workerRoot(project)}/${value} already exists`
    }
    return true
  }
  const suffix = kind === "remote" ? REMOTE_SUFFIX : SERVICE_SUFFIX
  if (!value.endsWith(suffix)) {
    return kind === "remote"
      ? `Remote names must end with ${REMOTE_SUFFIX} (e.g. quotes${REMOTE_SUFFIX})`
      : `Service names must end with ${SERVICE_SUFFIX} (e.g. quotes${SERVICE_SUFFIX})`
  }
  if (value === suffix.slice(1) || value === suffix) {
    return `Provide a name before ${suffix}`
  }
  if (RESERVED.has(value) || RESERVED.has(stripSuffix(value, suffix))) {
    return "Reserved name"
  }
  const folder = kind === "remote" ? productRoot(project) : serviceRoot(project)
  if (existsSync(join(root, folder, value))) {
    return `${folder}/${value} already exists`
  }
  return true
}
