import { ApiHttpError, apiRequest } from "@workspace/api-client"

import type { FlagContext, FlagDefinition } from "../port"

export type FlagOverride = {
  enabled: boolean
}

const FLAGS_BASE = "/flags"

export async function listFlags(): Promise<FlagDefinition[]> {
  const body = await apiRequest<{ flags: FlagDefinition[] }>(
    `${FLAGS_BASE}/flags`
  )
  return body.flags
}

export async function getFlag(key: string): Promise<FlagDefinition | null> {
  try {
    return await apiRequest<FlagDefinition>(
      `${FLAGS_BASE}/flags/${encodeURIComponent(key)}`
    )
  } catch (err) {
    if (err instanceof ApiHttpError && err.status === 404) return null
    throw err
  }
}

export async function upsertFlag(
  flag: FlagDefinition
): Promise<FlagDefinition> {
  return apiRequest<FlagDefinition>(
    `${FLAGS_BASE}/flags/${encodeURIComponent(flag.key)}`,
    {
      method: "PUT",
      body: JSON.stringify(flag),
    }
  )
}

export async function deleteFlag(key: string): Promise<void> {
  await apiRequest<void>(`${FLAGS_BASE}/flags/${encodeURIComponent(key)}`, {
    method: "DELETE",
  })
}

export async function getFlagOverride(
  key: string,
  orgId: string
): Promise<FlagOverride | null> {
  const body = await apiRequest<{ override: FlagOverride | null }>(
    `${FLAGS_BASE}/flags/${encodeURIComponent(key)}/overrides?orgId=${encodeURIComponent(orgId)}`
  )
  return body.override
}

export async function upsertFlagOverride(input: {
  key: string
  orgId: string
  enabled: boolean
}): Promise<void> {
  await apiRequest(
    `${FLAGS_BASE}/flags/${encodeURIComponent(input.key)}/overrides`,
    {
      method: "PUT",
      body: JSON.stringify({ orgId: input.orgId, enabled: input.enabled }),
    }
  )
}

export async function deleteFlagOverride(
  key: string,
  orgId: string
): Promise<void> {
  await apiRequest(
    `${FLAGS_BASE}/flags/${encodeURIComponent(key)}/overrides?orgId=${encodeURIComponent(orgId)}`,
    { method: "DELETE" }
  )
}

export async function evaluateFlag(
  key: string,
  context: FlagContext = {}
): Promise<boolean> {
  const body = await apiRequest<{ enabled: boolean }>(
    `${FLAGS_BASE}/evaluate`,
    {
      method: "POST",
      body: JSON.stringify({ key, context }),
    }
  )
  return body.enabled
}
