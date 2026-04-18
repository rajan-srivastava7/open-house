import { DATABASE_URL } from "@/lib/constants"
import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./src/lib/db/schema/index.js",
  out: "./src/lib/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: DATABASE_URL,
  },
  verbose: true,
  strict: true,
})
