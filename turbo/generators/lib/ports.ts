import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

export type PortsFile = Record<string, number>

export const TEMPLATE_PORTS: PortsFile = {
  shell: 5100,
  gateway: 5200,
  auth: 5201,
  "feature-flags": 5202,
  "control-panel": 5108,
  "feature-flags-mfe": 5109,
}

export function readPorts(root: string): PortsFile {
  const path = join(root, "tooling/dev-ports.json")
  return JSON.parse(readFileSync(path, "utf8")) as PortsFile
}

export function writePorts(root: string, ports: PortsFile) {
  writeFileSync(
    join(root, "tooling/dev-ports.json"),
    `${JSON.stringify(ports, null, 2)}\n`
  )
}

export function nextPort(ports: PortsFile, start: number) {
  const used = Object.values(ports)
  let candidate = start
  while (used.includes(candidate)) candidate += 1
  return candidate
}
