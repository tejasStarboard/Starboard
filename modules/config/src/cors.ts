/** Browser origins used in local MF + platform (shell, remotes, gateway). */
export function localWebOrigins(): string[] {
  const ports = [
    5100, 5101, 5102, 5103, 5104, 5105, 5106, 5107, 5108, 5109, 5110, 5112,
    5113, 5120, 5124, 5200,
  ]
  return ports.map((port) => `http://localhost:${port}`)
}
