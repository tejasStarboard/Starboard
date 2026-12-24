# AI port and Jev

## Layers

`modules/ai` and the gateway `/ai/*` routes are template. Any product can call them.

Jev classification and the freight extract schema are Starboard. They do not go into the template AI port.

## Why the current port is weak

`modules/ai` depends on `ai@^5.0.0` and only generates or streams text.

- Callers pass a `LanguageModel`. The port leaks SDK types.
- Messages are `{ role, content: string }` only.
- No structured output, tools, embeddings, rerank, or media.
- `stream` returns the raw `streamText` result.
- Gateway `/ai/chat` is still stub or `model_not_wired`.
- Product UI has no `@ai-sdk/react`.

Starboard email extract needs structured output. Other products will need the same port.

## Split the two models

| Job                             | Layer                             | Model                                        | Call                                |
| ------------------------------- | --------------------------------- | -------------------------------------------- | ----------------------------------- |
| Quote vs other                  | Starboard                         | Jev `jev-1.13.0` on Typesafe `/v1/systemone` | Starboard Jev client. `JEV_API_KEY` |
| Lanes, cargo, company, incoterm | Starboard schema on template port | Generative model through AI Gateway          | AiPort `generateObject`             |

Jev returns typed choices and calibrated probabilities. It is not a chat model. Starboard-2 uses it for quote-reply, company directory, geo, and cargo. This first RFQ mint uses Jev for classification.

## Target template port

Upgrade `ai` to `7.1.20`. Add `@workspace/ai-react` with `@ai-sdk/react@4.0.216`.

The port speaks workspace types. Only the adapter imports `ai` server APIs.

Methods:

- `generateText`, `streamText`
- `generateObject`, `streamObject` with a Zod schema
- `generateWithTools`, `streamWithTools`, `runAgent`
- `embed`, `embedMany`, `rerank`
- `generateImage`, `generateSpeech`, `transcribe`, `uploadFile`
- `toUIMessageStreamResponse` for `useChat`

Model ids are gateway strings. Defaults: `AI_DEFAULT_MODEL`, `AI_EMBEDDING_MODEL`, `AI_GATEWAY_API_KEY`.

Errors: `not_configured`, `rate_limited`, `aborted`, `invalid_output`, `provider_error`.

Adapters: Vercel gateway, and a memory fake for tests.

## Gateway

Session-gate:

- `POST /ai/chat`
- `POST /ai/complete`
- `POST /ai/object`
- `POST /ai/generate`
- `POST /ai/extract`

Keep the `/ai/*` rate limit. Audit usage: model, input tokens, output tokens.

Starboard services such as email-sync call AiPort in process. They do not go through the browser gateway.

## React

`@workspace/ai-react` re-exports `useChat`, `useCompletion`, `useObject`, and the client helpers. Product remotes import that package. A chat screen is not required in the first AI slice.

## Out of this AI slice

- Python `modules/ai-py` parity
- Product chat UI
- Jev implementation (Starboard ingest)
- Experimental video, batch, realtime, MCP, code mode
