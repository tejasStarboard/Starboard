export { InjectionToken } from "./token"
export { ServiceContainer, createContainer, type Container } from "./container"
export { FetchHttpClient, type HttpClient, type ModuleProvider } from "./module"
export {
  type AttributeMap,
  type AttributeValue,
  type JsonObject,
  type JsonPrimitive,
  type JsonValue,
  type Throwable,
} from "./types"

/** @deprecated Prefer InjectionToken + ServiceContainer */
export type ModuleName =
  | "auth"
  | "db"
  | "cache"
  | "storage"
  | "observability"
  | "analytics"
  | "audit"
  | "ai"
  | "feature-flags"

/** @deprecated Prefer ServiceContainer */
export class Registry {
  #modules = new Map<string, object>()

  register<T extends object>(name: ModuleName | string, impl: T) {
    this.#modules.set(name, impl)
  }

  get<T extends object>(name: ModuleName | string): T {
    const impl = this.#modules.get(name)
    if (!impl) {
      throw new Error(`Module "${name}" is not registered`)
    }
    return impl as T
  }

  has(name: ModuleName | string) {
    return this.#modules.has(name)
  }
}

/** @deprecated Prefer createContainer() */
export function createRegistry() {
  return new Registry()
}
