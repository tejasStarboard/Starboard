import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { FlagContext, FlagDefinition } from "../port"
import {
  deleteFlag,
  deleteFlagOverride,
  evaluateFlag,
  getFlag,
  getFlagOverride,
  listFlags,
  upsertFlag,
  upsertFlagOverride,
} from "./api"

export const flagKeys = {
  all: ["feature-flags"] as const,
  list: () => [...flagKeys.all, "list"] as const,
  detail: (key: string) => [...flagKeys.all, "detail", key] as const,
  override: (key: string, orgId: string) =>
    [...flagKeys.all, "override", key, orgId] as const,
  evaluate: (key: string, context: FlagContext) =>
    [...flagKeys.all, "evaluate", key, context] as const,
}

export function useFlags() {
  return useQuery({
    queryKey: flagKeys.list(),
    queryFn: listFlags,
  })
}

export function useFlag(key: string) {
  return useQuery({
    queryKey: flagKeys.detail(key),
    queryFn: () => getFlag(key),
    enabled: Boolean(key),
  })
}

export function useFlagOverride(key: string, orgId: string) {
  return useQuery({
    queryKey: flagKeys.override(key, orgId),
    queryFn: () => getFlagOverride(key, orgId),
    enabled: Boolean(key && orgId),
  })
}

export function useEvaluateFlag(key: string, context: FlagContext = {}) {
  return useQuery({
    queryKey: flagKeys.evaluate(key, context),
    queryFn: () => evaluateFlag(key, context),
    enabled: Boolean(key),
  })
}

export function useUpsertFlag() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (flag: FlagDefinition) => upsertFlag(flag),
    onSuccess: async (flag) => {
      await queryClient.invalidateQueries({ queryKey: flagKeys.list() })
      await queryClient.invalidateQueries({
        queryKey: flagKeys.detail(flag.key),
      })
    },
  })
}

export function useDeleteFlag() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (key: string) => deleteFlag(key),
    onSuccess: async (_void, key) => {
      await queryClient.invalidateQueries({ queryKey: flagKeys.list() })
      await queryClient.removeQueries({ queryKey: flagKeys.detail(key) })
    },
  })
}

export function useUpsertFlagOverride() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { key: string; orgId: string; enabled: boolean }) =>
      upsertFlagOverride(input),
    onSuccess: async (_void, input) => {
      await queryClient.invalidateQueries({
        queryKey: flagKeys.override(input.key, input.orgId),
      })
    },
  })
}

export function useDeleteFlagOverride() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { key: string; orgId: string }) =>
      deleteFlagOverride(input.key, input.orgId),
    onSuccess: async (_void, input) => {
      await queryClient.invalidateQueries({
        queryKey: flagKeys.override(input.key, input.orgId),
      })
    },
  })
}
