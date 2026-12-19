import { existsSync } from "node:fs"
import { join } from "node:path"

import { listChildDirs } from "./fs"

export const DEFAULT_PROJECT = "starboard"
export const PROJECTS_ROOT = "projects"

export function projectDir(project: string) {
  return `${PROJECTS_ROOT}/${project}`
}

export function productRoot(project: string) {
  return `${projectDir(project)}/product`
}

export function productHost(project: string) {
  return `${productRoot(project)}/shell`
}

export function serviceRoot(project: string) {
  return `${projectDir(project)}/services`
}

export function workerRoot(project: string) {
  return `${projectDir(project)}/workers`
}

export function domainRoot(project: string) {
  return `${projectDir(project)}/domains`
}

export function listProjects(root: string): string[] {
  return listChildDirs(join(root, PROJECTS_ROOT)).sort()
}

export function projectExists(root: string, project: string) {
  return existsSync(join(root, projectDir(project)))
}

export function validateProjectName(value: string, root: string, mustExist: boolean) {
  if (!/^[a-z][a-z0-9-]*$/.test(value)) {
    return "Use kebab-case starting with a letter"
  }
  const exists = projectExists(root, value)
  if (mustExist && !exists) {
    return `projects/${value} does not exist — run pnpm gen:project first`
  }
  if (!mustExist && exists) {
    return `projects/${value} already exists`
  }
  return true
}

/** Starboard keeps @workspace/*; other projects use @<project>/<name>. */
export function workspacePackageName(project: string, name: string) {
  return project === DEFAULT_PROJECT ? `@workspace/${name}` : `@${project}/${name}`
}

export function workerPackageName(project: string, name: string) {
  return workspacePackageName(project, `${name}-worker`)
}

export function remotePackageName(project: string, name: string) {
  return project === DEFAULT_PROJECT ? name : `${project}-${name}`
}

export function shellPackageName(project: string) {
  return project === DEFAULT_PROJECT ? "shell" : `${project}-shell`
}

/** Port map keys stay unprefixed for Starboard so existing tooling/dev-ports.json keeps working. */
export function portKey(project: string, name: string) {
  return project === DEFAULT_PROJECT ? name : `${project}/${name}`
}
