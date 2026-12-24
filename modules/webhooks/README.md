# `@workspace/webhooks`

Outbound customer webhooks for [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard).

## Verify signatures

```ts
import { createHmac, timingSafeEqual } from "node:crypto"

function verify(
  secret: string,
  rawBody: string,
  signatureHex: string
): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex")
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHex))
  } catch {
    return false
  }
}
```

Header: `x-webhook-signature` (hex HMAC-SHA256 of the raw body).
