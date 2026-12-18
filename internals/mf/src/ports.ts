export const devPorts = {
  shell: 5100,
  controlPanel: 5108,
  dashboard: 5101,
  settings: 5102,
  quotes: 5103,
  gateway: 5200,
  auth: 5201,
  featureFlags: 5202,
} as const

export type DevPortName = keyof typeof devPorts

export function remoteOrigin(port: number): string {
  return `http://localhost:${port}`
}

export function remoteEntryUrl(port: number): string {
  return `${remoteOrigin(port)}/remoteEntry.js`
}
