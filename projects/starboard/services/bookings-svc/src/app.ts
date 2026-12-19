import type { PermissionChecker } from "@workspace/auth"
import type { Db } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { BookingController } from "./controller"
import { HealthController } from "./controllers/health.controller"
import { BookingDao } from "./dao/booking.dao"
import { BookingManager } from "./manager"
import { BookingService } from "./service"

export function createBookingsSvcApp(options: {
  permissions: PermissionChecker
  db: Db
}) {
  const manager = new BookingManager(
    new BookingService(new BookingDao(options.db))
  )
  const health = new HealthController("bookings-svc")
  const bookings = new BookingController(manager, options.permissions)

  const app = new Hono()
  app.use("*", logger())
  app.use(
    "*",
    cors({
      origin: ["http://localhost:5100", "http://localhost:5200"],
      credentials: true,
    })
  )
  app.route("/", health.routes())
  app.route("/", bookings.routes())
  return app
}
