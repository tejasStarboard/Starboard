import type { Session } from "@workspace/auth"

type SessionResponse = {
  session: Session | null
}

/** Resolves the browser session by calling platform/auth `/session`. */
export class SessionService {
  constructor(private readonly authServiceUrl: string) {}

  async getSession(headers: Headers): Promise<Session | null> {
    const cookie = headers.get("cookie")
    if (!cookie) return null

    const res = await fetch(
      `${this.authServiceUrl.replace(/\/$/, "")}/session`,
      {
        method: "GET",
        headers: { cookie },
      }
    )

    if (!res.ok) return null

    const body = (await res.json()) as SessionResponse
    return body.session ?? null
  }
}
