export type EchoRecord = {
  message: string
  at: string
}

export interface EchoDao {
  save(message: string): Promise<EchoRecord>
}
