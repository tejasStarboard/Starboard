import { DrizzleEntityHistoryAdapter } from "@workspace/audit"
import type { PermissionChecker } from "@workspace/auth"
import type { Db } from "@workspace/db"
import { FxModule, type FxRatesPort } from "@workspace/fx"
import type { JobsPort } from "@workspace/jobs"
import type { StoragePort } from "@workspace/storage"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { DocumentSectionController } from "./controllers/document-section.controller"
import { DocumentTemplateController } from "./controllers/document-template.controller"
import { FxController } from "./controllers/fx.controller"
import { HealthController } from "./controllers/health.controller"
import { InternalController } from "./controllers/internal.controller"
import { PackCatalogController } from "./controllers/pack-catalog.controller"
import { PricingTierController } from "./controllers/pricing-tier.controller"
import { QuoteController } from "./controllers/quote.controller"
import { DocumentSectionDao } from "./dao/document-section.dao"
import { DocumentTemplateDao } from "./dao/document-template.dao"
import { PackCatalogDao } from "./dao/pack-catalog.dao"
import { PricingTierDao } from "./dao/pricing-tier.dao"
import { QuoteDao } from "./dao/quote.dao"
import { DocumentSectionManager } from "./managers/document-section.manager"
import { DocumentTemplateManager } from "./managers/document-template.manager"
import { PackCatalogManager } from "./managers/pack-catalog.manager"
import { PricingTierManager } from "./managers/pricing-tier.manager"
import { QuoteManager } from "./managers/quote.manager"
import { BookingPackCatalogService } from "./services/booking-pack-catalog.service"
import { DocumentSectionService } from "./services/document-section.service"
import { DocumentTemplateService } from "./services/document-template.service"
import { PackCatalogService } from "./services/pack-catalog.service"
import { PricingTierService } from "./services/pricing-tier.service"
import { QuoteService } from "./services/quote.service"

export type QuotesSvcDeps = {
  healthController: HealthController
  quoteController: QuoteController
  pricingTierController: PricingTierController
  packCatalogController: PackCatalogController
  documentTemplateController: DocumentTemplateController
  documentSectionController: DocumentSectionController
  internalController: InternalController
  fxController: FxController
}

export type QuotesSvcOptions = {
  permissions: PermissionChecker
  db: Db
  internalToken?: string | null
  jobs?: JobsPort | null
  storage?: StoragePort | null
  runPdfInline?: boolean
  fx?: FxRatesPort
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createQuotesSvcDeps(options: QuotesSvcOptions): QuotesSvcDeps {
  const pricingTierDao = new PricingTierDao(options.db)
  const fx = options.fx ?? new FxModule().create()
  const quoteService = new QuoteService(
    new QuoteDao(options.db, new DrizzleEntityHistoryAdapter(options.db)),
    pricingTierDao,
    {
      jobs: options.jobs ?? null,
      storage: options.storage ?? null,
      runPdfInline: options.runPdfInline,
      fx,
    }
  )
  const quoteManager = new QuoteManager(quoteService)
  const pricingTierManager = new PricingTierManager(
    new PricingTierService(pricingTierDao)
  )
  const packCatalogService = new PackCatalogService(
    new PackCatalogDao(options.db, "quote")
  )
  const bookingPackCatalogService = new BookingPackCatalogService(
    new PackCatalogDao(options.db, "booking")
  )
  const packCatalogManager = new PackCatalogManager(packCatalogService)
  const documentSectionDao = new DocumentSectionDao(options.db)
  const documentTemplateManager = new DocumentTemplateManager(
    new DocumentTemplateService(
      new DocumentTemplateDao(options.db),
      documentSectionDao,
      packCatalogService,
      bookingPackCatalogService
    )
  )
  const documentSectionManager = new DocumentSectionManager(
    new DocumentSectionService(
      documentSectionDao,
      packCatalogService,
      bookingPackCatalogService
    )
  )

  return {
    fxController: new FxController(fx, options.permissions),
    healthController: new HealthController("quotes-svc"),
    quoteController: new QuoteController(quoteManager, options.permissions),
    pricingTierController: new PricingTierController(
      pricingTierManager,
      options.permissions
    ),
    packCatalogController: new PackCatalogController(
      packCatalogManager,
      options.permissions
    ),
    documentTemplateController: new DocumentTemplateController(
      documentTemplateManager,
      options.permissions
    ),
    documentSectionController: new DocumentSectionController(
      documentSectionManager,
      options.permissions
    ),
    internalController: new InternalController(
      quoteManager,
      options.internalToken ?? null
    ),
  }
}

export class QuotesSvcApplication {
  constructor(private readonly deps: QuotesSvcDeps) {}

  createApp(): Hono {
    const app = new Hono()

    app.use("*", logger())
    app.use(
      "*",
      cors({
        origin: ["http://localhost:5100", "http://localhost:5200"],
        credentials: true,
      })
    )

    app.route("/", this.deps.healthController.routes())
    app.route("/", this.deps.quoteController.routes())
    app.route("/", this.deps.pricingTierController.routes())
    app.route("/", this.deps.packCatalogController.routes())
    app.route("/", this.deps.documentSectionController.routes())
    app.route("/", this.deps.documentTemplateController.routes())
    app.route("/", this.deps.internalController.routes())
    app.route("/", this.deps.fxController.routes())

    return app
  }
}

export function createQuotesSvcApp(options: QuotesSvcOptions) {
  return new QuotesSvcApplication(createQuotesSvcDeps(options)).createApp()
}
