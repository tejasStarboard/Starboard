import type { EchoDao, EchoRecord } from "../dao/echo.dao"

export class EchoService {
  constructor(
    private readonly dao: EchoDao,
    private readonly serviceName: string
  ) {}

  async echo(message: string): Promise<EchoRecord & { service: string }> {
    const record = await this.dao.save(message)
    return { ...record, service: this.serviceName }
  }
}
