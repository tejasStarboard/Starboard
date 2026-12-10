import { defineConfig } from "drizzle-kit"

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgres://starboard:starboard@localhost:5432/starboard"

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/auth-schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
  schemaFilter: ["auth"],
})
