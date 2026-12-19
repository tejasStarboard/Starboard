import {
  boolean,
  index,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

/** Console admin messaging — PostgreSQL schema `admin`. */
export const admin = pgSchema("admin")

export const banners = admin.table("banners", {
  id: uuid("id").defaultRandom().primaryKey(),
  /** Singleton key — typically `site`. */
  key: text("key").notNull().unique(),
  message: text("message").notNull().default(""),
  enabled: boolean("enabled").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const announcements = admin.table(
  "announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("announcements_published_at_idx").on(table.publishedAt)]
)

export type AdminSchema = typeof admin
export type BannerRow = typeof banners.$inferSelect
export type BannerInsert = typeof banners.$inferInsert
export type AnnouncementRow = typeof announcements.$inferSelect
export type AnnouncementInsert = typeof announcements.$inferInsert
