import type { EchoService } from "../services/echo.service"

export class EchoManager {
  constructor(private readonly echoService: EchoService) {}

  echo(message: string) {
    return this.echoService.echo(message)
  }
}
