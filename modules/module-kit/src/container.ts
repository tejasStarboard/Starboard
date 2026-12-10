import type { InjectionToken } from "./token"

/** Abstraction for resolving dependencies (DIP). */
export interface Container {
  bind<T extends object>(token: InjectionToken<T>, implementation: T): this
  resolve<T extends object>(token: InjectionToken<T>): T
  tryResolve<T extends object>(token: InjectionToken<T>): T | undefined
  has<T extends object>(token: InjectionToken<T>): boolean
}

/**
 * Simple DI container keyed by token symbols.
 * Values are constrained to `object` (ports, configs, adapters).
 */
export class ServiceContainer implements Container {
  readonly #services = new Map<symbol, object>()

  bind<T extends object>(token: InjectionToken<T>, implementation: T): this {
    this.#services.set(token.key, implementation)
    return this
  }

  resolve<T extends object>(token: InjectionToken<T>): T {
    const impl = this.#services.get(token.key)
    if (impl === undefined) {
      throw new Error(`No binding for ${token.toString()}`)
    }
    return impl as T
  }

  tryResolve<T extends object>(token: InjectionToken<T>): T | undefined {
    const impl = this.#services.get(token.key)
    return impl === undefined ? undefined : (impl as T)
  }

  has<T extends object>(token: InjectionToken<T>): boolean {
    return this.#services.has(token.key)
  }
}

export function createContainer(): ServiceContainer {
  return new ServiceContainer()
}
