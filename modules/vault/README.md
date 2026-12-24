# `@workspace/vault`

Secret storage port for [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard) (memory / Hashicorp KV v2).

## Boot-time delivery

Set `VAULT_DELIVER_MAP` to a JSON object mapping env keys to Vault paths:

```bash
VAULT_PROVIDER=hashicorp
VAULT_DELIVER_MAP={"STRIPE_SECRET_KEY":"secret/data/stripe/secret_key"}
```

Gateway calls `loadSecretsFromVault` after Vault is registered. Existing process
env wins (delivered values do not overwrite). Carrier credentials continue to
use per-org paths via settings-svc.
