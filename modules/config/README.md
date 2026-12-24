# `@workspace/config`

Runtime config for [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard): **dotenv → Zod**.

## Local

`ConfigModule` / `loadServerEnv` load `.env` then `.env.local` (no override of
already-set process env), apply `APP_PROFILE=starboard` provider defaults when
set, then parse with `serverEnvSchema`.

## Deploy

Pulumi (or ESC) injects secrets into the process environment at deploy time.
There is no Pulumi ESC runtime adapter — values arrive as ordinary env vars
and still pass through Zod.
