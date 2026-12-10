import {
  evaluateFlag,
  type FlagContext,
  type FlagDefinition,
} from "@workspace/feature-flags"

import type { FlagDao } from "../dao/flag.dao"

/** Domain logic for flags — evaluation + CRUD via DAO. */
export class FlagService {
  constructor(private readonly dao: FlagDao) {}

  list(): Promise<FlagDefinition[]> {
    return this.dao.list()
  }

  get(key: string): Promise<FlagDefinition | null> {
    return this.dao.get(key)
  }

  upsert(flag: FlagDefinition): Promise<FlagDefinition> {
    return this.dao.upsert(flag)
  }

  delete(key: string): Promise<boolean> {
    return this.dao.delete(key)
  }

  async evaluate(key: string, context: FlagContext = {}): Promise<boolean> {
    const flag = await this.dao.get(key)
    return evaluateFlag(flag, context)
  }
}
