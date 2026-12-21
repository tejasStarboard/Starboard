import { hasPermission, type PermissionChecker } from "@workspace/auth"
import { Hono } from "hono"

import { handleCrmError, listQuery, requireOrg } from "../crm-http"
import type { CrmManager } from "../managers/crm.manager"
import { crmWriteSchema } from "./crm-write-schema"

export class DirectoryController {
  constructor(
    private readonly manager: CrmManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()
    const read = hasPermission(this.permissions, "quotes:read")

    app.get("/search", read, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      const items = await this.manager.search(org.orgId, c.req.query("q") ?? "")
      return c.json({ items })
    })

    this.mountCrud(app, {
      path: "/accounts",
      list: (orgId, query) => this.manager.listAccounts(orgId, query),
      get: (orgId, id) => this.manager.getAccount(orgId, id),
      create: (orgId, body) => this.manager.createAccount(orgId, body),
      update: (orgId, id, body) => this.manager.updateAccount(orgId, id, body),
      remove: (orgId, id) => this.manager.deactivateAccount(orgId, id),
    })
    this.mountCrud(app, {
      path: "/contacts",
      list: (orgId, query) => this.manager.listContacts(orgId, query),
      get: (orgId, id) => this.manager.getContact(orgId, id),
      create: (orgId, body) => this.manager.createContact(orgId, body),
      update: (orgId, id, body) => this.manager.updateContact(orgId, id, body),
      remove: (orgId, id) => this.manager.deactivateContact(orgId, id),
    })
    this.mountCrud(app, {
      path: "/activities",
      list: (orgId, query) => this.manager.listActivities(orgId, query),
      get: (orgId, id) => this.manager.getActivity(orgId, id),
      create: (orgId, body) => this.manager.createActivity(orgId, body),
      update: (orgId, id, body) => this.manager.updateActivity(orgId, id, body),
      remove: (orgId, id) => this.manager.deactivateActivity(orgId, id),
    })

    return app
  }

  private mountCrud(
    app: Hono,
    spec: {
      path: string
      list: (
        orgId: string,
        query: ReturnType<typeof listQuery>
      ) => Promise<unknown>
      get: (orgId: string, id: string) => Promise<unknown>
      create: (orgId: string, body: Record<string, unknown>) => Promise<unknown>
      update: (
        orgId: string,
        id: string,
        body: Record<string, unknown>
      ) => Promise<unknown>
      remove: (orgId: string, id: string) => Promise<unknown>
    }
  ) {
    const read = hasPermission(this.permissions, "quotes:read")
    const write = hasPermission(this.permissions, "quotes:write")

    app.get(spec.path, read, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      const items = await spec.list(org.orgId, listQuery(c))
      return c.json({ items })
    })

    app.post(spec.path, write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = crmWriteSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(await spec.create(org.orgId, body), 201)
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.get(`${spec.path}/:id`, read, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        return c.json(await spec.get(org.orgId, c.req.param("id")))
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.put(`${spec.path}/:id`, write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = crmWriteSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(await spec.update(org.orgId, c.req.param("id"), body))
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.delete(`${spec.path}/:id`, write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        await spec.remove(org.orgId, c.req.param("id"))
        return c.json({ ok: true })
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })
  }
}
