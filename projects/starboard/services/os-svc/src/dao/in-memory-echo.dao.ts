import type { EchoDao, EchoRecord } from "./echo.dao"

export class InMemoryEchoDao implements EchoDao {
  readonly #records: EchoRecord[] = []

  async save(message: string): Promise<EchoRecord> {
    const record = { message, at: new Date().toISOString() }
    this.#records.push(record)
    return record
  }
}
