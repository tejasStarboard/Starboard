type FederationRemote = {
  type: "module"
  name: string
  entry: string
}

export type ProductShellOptions = {
  port: number
  federationName: string
  remotes: Record<string, FederationRemote>
}

export function defineProductShellConfig(
  resolveOptions: (env: { mode: string }) => ProductShellOptions
): unknown
