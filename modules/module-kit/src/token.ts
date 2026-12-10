/**
 * Typed injection key. `T` is phantom — only used for compile-time resolution.
 * Runtime identity is the unique `key` symbol so the container can store
 * heterogeneous object bindings safely.
 */
export class InjectionToken<T extends object> {
  declare readonly __type: T
  readonly key: symbol

  constructor(readonly description: string) {
    this.key = Symbol(description)
  }

  toString() {
    return `InjectionToken(${this.description})`
  }
}
