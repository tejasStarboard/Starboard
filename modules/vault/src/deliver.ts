import type { VaultPort } from "./port"

/**
 * Read a secret for runtime use (alias of get with clearer intent).
 */
export async function deliverSecret(
  vault: VaultPort,
  path: string
): Promise<string | null> {
  return vault.getSecret(path)
}

/**
 * Parse `VAULT_DELIVER_MAP` JSON `{ "ENV_KEY": "vault/path" }` and inject into
 * `process.env` when values are present. Skips keys already set in the environment.
 */
export async function loadSecretsFromVault(
  vault: VaultPort,
  mapJson: string | undefined,
  env: Record<string, string | undefined> = process.env
): Promise<Record<string, string>> {
  if (!mapJson?.trim()) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(mapJson)
  } catch {
    throw new Error("VAULT_DELIVER_MAP must be valid JSON")
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("VAULT_DELIVER_MAP must be a JSON object")
  }

  const delivered: Record<string, string> = {}
  for (const [envKey, path] of Object.entries(parsed)) {
    if (typeof path !== "string" || !path) continue
    if (env[envKey]) continue
    const value = await deliverSecret(vault, path)
    if (value == null) continue
    env[envKey] = value
    delivered[envKey] = path
  }
  return delivered
}
