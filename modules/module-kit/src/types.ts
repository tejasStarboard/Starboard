/** JSON-serializable scalar. */
export type JsonPrimitive = string | number | boolean | null

/** JSON-serializable value (Redis/API/audit payloads). */
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[]

export type JsonObject = { readonly [key: string]: JsonValue }

/** Flat telemetry / analytics attribute bag. */
export type AttributeValue = string | number | boolean | null

export type AttributeMap = Readonly<Record<string, AttributeValue>>

/** Catchable failure values accepted by observability ports. */
export type Throwable = Error | string
